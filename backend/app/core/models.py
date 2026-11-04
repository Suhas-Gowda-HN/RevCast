import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    datasets = relationship("Dataset", back_populates="user", cascade="all, delete-orphan")

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    persona = Column(String(50), nullable=True)  # tutor, cafe, enterprise, custom
    n_rows = Column(Integer, default=0)
    freq = Column(String(20), default="M")
    start_date = Column(String(50), nullable=True)
    end_date = Column(String(50), nullable=True)
    schema_json = Column(Text, nullable=True)   # detected columns: date_col, revenue_col, series_id_col, driver_cols
    quality_json = Column(Text, nullable=True)  # missing counts, duplicates, outliers, gaps
    file_path = Column(String(500), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="datasets")
    jobs = relationship("ForecastJob", back_populates="dataset", cascade="all, delete-orphan")

class ForecastJob(Base):
    __tablename__ = "forecast_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_id = Column(String(36), ForeignKey("datasets.id"), nullable=False, index=True)
    horizon = Column(Integer, default=12)
    models_json = Column(Text, nullable=False) # list of model keys requested
    status = Column(String(50), default="queued") # queued, running, done, failed
    progress = Column(Integer, default=0) # 0 to 100
    stage = Column(String(100), default="Initialized")
    error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    finished_at = Column(DateTime, nullable=True)

    dataset = relationship("Dataset", back_populates="jobs")
    forecasts = relationship("Forecast", back_populates="job", cascade="all, delete-orphan")

class Forecast(Base):
    __tablename__ = "forecasts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    job_id = Column(String(36), ForeignKey("forecast_jobs.id"), nullable=False, index=True)
    series_id = Column(String(100), default="total")
    best_model = Column(String(50), nullable=False)
    leaderboard_json = Column(Text, nullable=False) # sMAPE, MAE, RMSE, coverage, rank
    forecast_json = Column(Text, nullable=False)    # history + per-model forecasts (P10, P50, P90)
    backtest_json = Column(Text, nullable=False)    # fold predictions, actual vs predicted, residuals
    importance_json = Column(Text, nullable=True)   # permutation importance for drivers/lags
    loss_curves_json = Column(Text, nullable=True)  # legacy / training loss curves
    narrative_text = Column(Text, nullable=True)    # plain-English summary
    
    # Model X-Ray Additions
    xray_json = Column(Text, nullable=True)            # stations 1-4 activations & representations
    training_trace_json = Column(Text, nullable=True)  # station 5-6 training replay & loss
    transfer_json = Column(Text, nullable=True)        # station 7 transfer learning comparison
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    job = relationship("ForecastJob", back_populates="forecasts")
