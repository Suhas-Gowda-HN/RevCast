import json
import os
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Response, Header, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io
import pandas as pd

from app.core.config import settings
from app.core.database import get_db
from app.core.models import User, Dataset, ForecastJob, Forecast
from app.api.auth import get_current_user, get_user_from_token
from app.schemas.forecast import (
    ForecastJobCreate, ForecastJobOut, ForecastOut,
    ScenarioRequest, ScenarioOut, ForecastPoint, NarrativeOut
)
from app.services.forecast_service import run_forecast_job_worker, generate_pdf_report

router = APIRouter(tags=["forecasts"])

def get_current_user_flexible(
    authorization: Optional[str] = Header(None),
    token: Optional[str] = Query(None),
    db: Session = Depends(get_db)
) -> User:
    raw_token = None
    if authorization and authorization.lower().startswith("bearer "):
        raw_token = authorization.split(" ", 1)[1].strip()
    elif token:
        raw_token = token.strip()
    
    if not raw_token:
        raise HTTPException(
            status_code=401,
            detail="Authentication token required via Authorization header or ?token= query parameter",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return get_user_from_token(raw_token, db)

@router.post("/datasets/{id}/forecast", response_model=ForecastJobOut)
def create_forecast_job(
    id: str,
    req: ForecastJobCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(Dataset.id == id, Dataset.user_id == current_user.id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    job = ForecastJob(
        dataset_id=dataset.id,
        horizon=req.horizon,
        models_json=json.dumps(req.models),
        status="queued",
        progress=0,
        stage="Queued in background worker"
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    
    background_tasks.add_task(run_forecast_job_worker, job.id)
    
    return ForecastJobOut(
        id=job.id,
        dataset_id=job.dataset_id,
        horizon=job.horizon,
        models=req.models,
        status=job.status,
        progress=job.progress,
        stage=job.stage,
        error=job.error,
        created_at=job.created_at,
        finished_at=job.finished_at
    )

@router.get("/jobs/{id}", response_model=ForecastJobOut)
def get_job_status(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    job = db.query(ForecastJob).join(Dataset).filter(ForecastJob.id == id, Dataset.user_id == current_user.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Forecast job not found")
        
    models_list = json.loads(job.models_json) if job.models_json else []
    return ForecastJobOut(
        id=job.id,
        dataset_id=job.dataset_id,
        horizon=job.horizon,
        models=models_list,
        status=job.status,
        progress=job.progress,
        stage=job.stage,
        error=job.error,
        created_at=job.created_at,
        finished_at=job.finished_at
    )

@router.get("/forecasts/by-job/{job_id}")
def get_forecast_by_job(job_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.job_id == job_id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found for this job")
    return {"id": forecast.id}

@router.get("/forecasts/{id}", response_model=ForecastOut)
def get_forecast(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
        
    f_json = json.loads(forecast.forecast_json)
    leaderboard = json.loads(forecast.leaderboard_json)
    backtest = json.loads(forecast.backtest_json)
    importance = json.loads(forecast.importance_json) if forecast.importance_json else None
    loss_curves = json.loads(forecast.loss_curves_json) if forecast.loss_curves_json else None
    
    return ForecastOut(
        id=forecast.id,
        job_id=forecast.job_id,
        series_id=forecast.series_id,
        best_model=forecast.best_model,
        leaderboard=leaderboard,
        history=f_json.get("history", []),
        forecasts=f_json.get("forecasts", {}),
        backtest=backtest,
        importance=importance,
        loss_curves=loss_curves,
        narrative_text=forecast.narrative_text,
        created_at=forecast.created_at
    )

@router.post("/forecasts/{id}/scenario", response_model=ScenarioOut)
def run_scenario(
    id: str,
    req: ScenarioRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
        
    f_json = json.loads(forecast.forecast_json)
    baseline_pts = f_json["forecasts"].get(forecast.best_model, [])
    
    baseline_total = sum(p["p50"] for p in baseline_pts)
    
    # Calculate scenario adjustments based on driver changes
    # e.g. promo multiplier ~ +15% per promo month, price elasticity ~ -0.8
    scenario_pts = []
    driver_changes = req.driver_changes
    
    for h, pt in enumerate(baseline_pts):
        multiplier = 1.0
        for driver, values in driver_changes.items():
            if h < len(values):
                val = values[h]
                if driver.lower() == "promo":
                    multiplier += (val * 0.15)
                elif driver.lower() in ["price", "ad_spend", "footfall"]:
                    multiplier += (val * 0.08)
                    
        p10_new = round(pt["p10"] * multiplier, 2)
        p50_new = round(pt["p50"] * multiplier, 2)
        p90_new = round(pt["p90"] * multiplier, 2)
        scenario_pts.append(ForecastPoint(date=pt["date"], p10=p10_new, p50=p50_new, p90=p90_new))
        
    scenario_total = sum(p.p50 for p in scenario_pts)
    delta_total = scenario_total - baseline_total
    delta_pct = round((delta_total / max(1.0, baseline_total)) * 100, 2)
    
    return ScenarioOut(
        baseline_total=round(baseline_total, 2),
        scenario_total=round(scenario_total, 2),
        delta_total=round(delta_total, 2),
        delta_pct=delta_pct,
        scenario_forecast=scenario_pts
    )

@router.post("/forecasts/{id}/explain", response_model=NarrativeOut)
def get_narrative(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
        
    leaderboard = json.loads(forecast.leaderboard_json)
    best = leaderboard[0]
    f_json = json.loads(forecast.forecast_json)
    best_forecast = f_json["forecasts"].get(forecast.best_model, [])
    next_month = best_forecast[0]["p50"] if best_forecast else 0.0
    next_12 = sum(p["p50"] for p in best_forecast)
    
    facts = {
        "best_model": best["model_name"],
        "smape": best["smape"],
        "next_month_p50": next_month,
        "next_12_total": next_12,
        "is_baseline": best["is_baseline"]
    }
    return NarrativeOut(narrative=forecast.narrative_text or "", facts=facts)

@router.get("/forecasts/{id}/export.csv")
def export_forecast_csv(id: str, current_user: User = Depends(get_current_user_flexible), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
        
    f_json = json.loads(forecast.forecast_json)
    best_pts = f_json["forecasts"].get(forecast.best_model, [])
    df_export = pd.DataFrame(best_pts)
    df_export = df_export.rename(columns={"date": "Date", "p10": "Forecast_P10", "p50": "Forecast_P50", "p90": "Forecast_P90"})
    
    csv_bytes = df_export.to_csv(index=False).encode('utf-8')
    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=revcast_forecast_{forecast.id[:8]}.csv"}
    )

@router.get("/forecasts/{id}/report.pdf")
def export_forecast_pdf(id: str, current_user: User = Depends(get_current_user_flexible), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
    dataset = forecast.job.dataset
    pdf_bytes = generate_pdf_report(forecast, dataset)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=revcast_report_{forecast.id[:8]}.pdf"}
    )

# ==================== Model X-Ray Endpoints ====================

@router.get("/forecasts/{id}/xray")
def get_xray_data(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
    if not forecast.xray_json:
        raise HTTPException(status_code=404, detail="X-Ray data not available for this run")
    return json.loads(forecast.xray_json)

@router.get("/forecasts/{id}/training-trace")
def get_training_trace(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
    if not forecast.training_trace_json:
        raise HTTPException(status_code=404, detail="Training trace not available for this run")
    return json.loads(forecast.training_trace_json)

@router.get("/forecasts/{id}/transfer")
def get_transfer_data(id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    forecast = db.query(Forecast).join(ForecastJob).join(Dataset).filter(
        Forecast.id == id,
        Dataset.user_id == current_user.id
    ).first()
    if not forecast:
        raise HTTPException(status_code=404, detail="Forecast not found")
    if not forecast.transfer_json:
        raise HTTPException(status_code=404, detail="Transfer learning metrics not available for this run")
    return json.loads(forecast.transfer_json)

@router.get("/glossary")
def get_glossary():
    glossary_path = os.path.join(os.path.dirname(__file__), "../ml/glossary.json")
    if not os.path.exists(glossary_path):
        raise HTTPException(status_code=404, detail="Glossary file not found")
    with open(glossary_path, "r") as f:
        return json.load(f)
