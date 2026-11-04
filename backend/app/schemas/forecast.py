from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from datetime import datetime

class ForecastJobCreate(BaseModel):
    horizon: int = 12
    models: List[str] = ["seasonal_naive", "ets", "lstm", "gru", "cnn", "transformer"]
    series_id: Optional[str] = None

class ForecastJobOut(BaseModel):
    id: str
    dataset_id: str
    horizon: int
    models: List[str]
    status: str
    progress: int
    stage: Optional[str] = "Running"
    error: Optional[str] = None
    created_at: datetime
    finished_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class LeaderboardEntry(BaseModel):
    model_key: str
    model_name: str
    is_baseline: bool
    smape: float
    mae: float
    rmse: float
    coverage: float
    rank: int

class ForecastPoint(BaseModel):
    date: str
    p10: float
    p50: float
    p90: float

class HistoryPoint(BaseModel):
    date: str
    actual: float

class ForecastOut(BaseModel):
    id: str
    job_id: str
    series_id: str
    best_model: str
    leaderboard: List[LeaderboardEntry]
    history: List[HistoryPoint]
    forecasts: Dict[str, List[ForecastPoint]]
    backtest: Dict[str, Any]
    importance: Optional[Dict[str, float]] = None
    loss_curves: Optional[Dict[str, Any]] = None
    narrative_text: Optional[str] = None
    created_at: datetime

class ScenarioRequest(BaseModel):
    driver_changes: Dict[str, List[float]] # e.g. {"promo": [1, 1, 0, ...], "price": [199, ...]}

class ScenarioOut(BaseModel):
    baseline_total: float
    scenario_total: float
    delta_total: float
    delta_pct: float
    scenario_forecast: List[ForecastPoint]

class NarrativeOut(BaseModel):
    narrative: str
    facts: Dict[str, Any]
