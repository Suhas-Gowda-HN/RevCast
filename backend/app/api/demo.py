import os
import shutil
import json
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.models import User, Dataset
from app.api.auth import get_current_user
from app.schemas.dataset import DatasetOut, SchemaInfo, QualityReport
from app.services.cleaning import detect_columns, inspect_and_clean_data

router = APIRouter(prefix="/demo-datasets", tags=["demo"])

DEMO_CONFIGS = {
    "tutor": {
        "key": "tutor",
        "name": "Academic Tutor & Freelancer",
        "persona": "tutor",
        "description": "36 months of private tutoring revenue with sessions and promo events (₹20k–₹60k/month).",
        "filename": "tutor.csv",
        "currency": "₹"
    },
    "cafe": {
        "key": "cafe",
        "name": "Cafe Bella Vista",
        "persona": "cafe",
        "description": "48 months of specialty cafe sales with footfall and avg ticket price (₹3–₹8 Lakh/month).",
        "filename": "cafe.csv",
        "currency": "₹"
    },
    "enterprise": {
        "key": "enterprise",
        "name": "SaaS Platform Suite",
        "persona": "enterprise",
        "description": "84 months across 5 product lines with marketing ad spend and sales headcount.",
        "filename": "enterprise.csv",
        "currency": "₹"
    }
}

@router.get("")
def list_demo_datasets():
    demos = []
    for key, cfg in DEMO_CONFIGS.items():
        file_path = os.path.join(settings.DEMO_DIR, cfg["filename"])
        n_rows = 0
        columns = []
        if os.path.exists(file_path):
            df = pd.read_csv(file_path)
            n_rows = len(df)
            columns = df.columns.tolist()
            
        demos.append({
            "key": key,
            "name": cfg["name"],
            "persona": cfg["persona"],
            "description": cfg["description"],
            "currency": cfg["currency"],
            "n_rows": n_rows,
            "columns": columns
        })
    return demos

@router.post("/{key}/load", response_model=DatasetOut)
def load_demo_dataset(key: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if key not in DEMO_CONFIGS:
        raise HTTPException(status_code=404, detail="Demo dataset not found")
        
    cfg = DEMO_CONFIGS[key]
    source_path = os.path.join(settings.DEMO_DIR, cfg["filename"])
    if not os.path.exists(source_path):
        raise HTTPException(status_code=404, detail="Demo dataset file missing from server")
        
    user_filename = f"demo_{key}_{current_user.id[:8]}.csv"
    dest_path = os.path.join(settings.UPLOAD_DIR, user_filename)
    shutil.copyfile(source_path, dest_path)
    
    df_raw = pd.read_csv(dest_path)
    detected_schema = detect_columns(df_raw)
    detected_schema.currency_symbol = cfg["currency"]
    
    df_clean, quality_report = inspect_and_clean_data(
        df=df_raw,
        date_col=detected_schema.date_col,
        revenue_col=detected_schema.revenue_col,
        series_id_col=detected_schema.series_id_col,
        driver_cols=detected_schema.driver_cols
    )
    df_clean.to_csv(dest_path, index=False)
    
    start_dt = str(df_clean[detected_schema.date_col].min())[:10]
    end_dt = str(df_clean[detected_schema.date_col].max())[:10]
    
    dataset = Dataset(
        user_id=current_user.id,
        name=cfg["name"],
        persona=cfg["persona"],
        n_rows=len(df_clean),
        freq="M",
        start_date=start_dt,
        end_date=end_dt,
        schema_json=json.dumps(detected_schema.model_dump()),
        quality_json=json.dumps(quality_report.model_dump()),
        file_path=dest_path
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
