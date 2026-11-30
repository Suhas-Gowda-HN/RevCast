import os
import json
import uuid
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.models import User, Dataset
from app.api.auth import get_current_user
from app.schemas.dataset import DatasetOut, ColumnMappingRequest, SchemaInfo, QualityReport
from app.services.cleaning import detect_columns, inspect_and_clean_data

router = APIRouter(prefix="/datasets", tags=["datasets"])

@router.post("", response_model=DatasetOut)
async def upload_dataset(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
        
    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds maximum 5MB size limit.")
        
    safe_filename = os.path.basename(file.filename)
    saved_name = f"{uuid.uuid4().hex[:12]}_{safe_filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, saved_name)
    with open(file_path, "wb") as f:
        f.write(contents)
        
    try:
        try:
            df_raw = pd.read_csv(file_path, encoding="utf-8-sig")
        except UnicodeDecodeError:
            df_raw = pd.read_csv(file_path, encoding="latin-1")
        if len(df_raw.columns) == 1:
            # Handle semicolon or tab-delimited CSVs exported from Mac Numbers/Excel
            df_raw = pd.read_csv(file_path, sep=None, engine="python", encoding="utf-8-sig")
        df_raw.columns = [str(c).strip().lstrip("\ufeff") for c in df_raw.columns]
    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail=f"Could not read CSV: {str(e)}")
        
    if df_raw.empty or len(df_raw.columns) < 2:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail="CSV must contain at least a date column and a revenue column.")
        
    try:
        detected_schema = detect_columns(df_raw)
        df_clean, quality_report = inspect_and_clean_data(
            df=df_raw,
            date_col=detected_schema.date_col,
            revenue_col=detected_schema.revenue_col,
            series_id_col=detected_schema.series_id_col,
            driver_cols=detected_schema.driver_cols
        )
        # inspect_and_clean_data standardizes the date column to 'date'
        detected_schema.date_col = "date"
        df_clean.to_csv(file_path, index=False)
    except ValueError as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail=f"Failed to process CSV: {str(e)}")
    
    start_dt = str(df_clean["date"].min())[:10]
    end_dt = str(df_clean["date"].max())[:10]
    
    dataset = Dataset(
        user_id=current_user.id,
        name=safe_filename.rsplit(".", 1)[0].replace("_", " ").title(),
        persona="custom",
        n_rows=len(df_clean),
        freq="M",
        start_date=start_dt,
        end_date=end_dt,
        schema_json=json.dumps(detected_schema.model_dump()),
        quality_json=json.dumps(quality_report.model_dump()),
        file_path=file_path
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    
    return DatasetOut(
        id=dataset.id,
        user_id=dataset.user_id,
        name=dataset.name,
        persona=dataset.persona,
        n_rows=dataset.n_rows,
        freq=dataset.freq,
        start_date=dataset.start_date,
        end_date=dataset.end_date,
        schema_info=detected_schema,
        quality_report=quality_report,
        created_at=dataset.created_at
    )

@router.get("", response_model=list[DatasetOut])
def list_datasets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    datasets = db.query(Dataset).filter(Dataset.user_id == current_user.id).order_by(Dataset.created_at.desc()).all()
    results = []
    for d in datasets:
        schema_info = SchemaInfo(**json.loads(d.schema_json)) if d.schema_json else None
        quality_report = QualityReport(**json.loads(d.quality_json)) if d.quality_json else None
        results.append(DatasetOut(
            id=d.id,
            user_id=d.user_id,
            name=d.name,
            persona=d.persona,
            n_rows=d.n_rows,
            freq=d.freq,
            start_date=d.start_date,
            end_date=d.end_date,
            schema_info=schema_info,
            quality_report=quality_report,
            created_at=d.created_at
        ))
    return results

@router.get("/{id}", response_model=DatasetOut)
def get_dataset(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    d = db.query(Dataset).filter(Dataset.id == id, Dataset.user_id == current_user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    schema_info = SchemaInfo(**json.loads(d.schema_json)) if d.schema_json else None
    quality_report = QualityReport(**json.loads(d.quality_json)) if d.quality_json else None
    return DatasetOut(
        id=d.id,
        user_id=d.user_id,
        name=d.name,
        persona=d.persona,
        n_rows=d.n_rows,
        freq=d.freq,
        start_date=d.start_date,
        end_date=d.end_date,
        schema_info=schema_info,
        quality_report=quality_report,
        created_at=d.created_at
    )

@router.patch("/{id}/mapping", response_model=DatasetOut)
def update_mapping(id: str, req: ColumnMappingRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    d = db.query(Dataset).filter(Dataset.id == id, Dataset.user_id == current_user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    df_raw = pd.read_csv(d.file_path)
    date_col_to_use = req.date_col if req.date_col in df_raw.columns else "date"
    df_clean, quality_report = inspect_and_clean_data(
        df=df_raw,
        date_col=date_col_to_use,
        revenue_col=req.revenue_col,
        series_id_col=req.series_id_col,
        driver_cols=req.driver_cols,
        outlier_action=req.outlier_action,
        fill_gaps=req.fill_gaps
    )
    df_clean.to_csv(d.file_path, index=False)
    
    schema_info = SchemaInfo(
        date_col="date",
        revenue_col=req.revenue_col,
        series_id_col=req.series_id_col,
        driver_cols=req.driver_cols,
        currency_symbol=req.currency_symbol or "₹"
    )
    d.n_rows = len(df_clean)
    d.schema_json = json.dumps(schema_info.model_dump())
    d.quality_json = json.dumps(quality_report.model_dump())
    db.commit()
    db.refresh(d)
    
    return DatasetOut(
        id=d.id,
        user_id=d.user_id,
        name=d.name,
        persona=d.persona,
        n_rows=d.n_rows,
        freq=d.freq,
        start_date=d.start_date,
        end_date=d.end_date,
        schema_info=schema_info,
        quality_report=quality_report,
        created_at=d.created_at
    )

@router.delete("/{id}")
def delete_dataset(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    d = db.query(Dataset).filter(Dataset.id == id, Dataset.user_id == current_user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if os.path.exists(d.file_path):
        try:
            os.remove(d.file_path)
        except Exception:
            pass
    db.delete(d)
    db.commit()
    return {"status": "success", "message": "Dataset deleted"}
