from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.core.models import User, Dataset, ForecastJob, Forecast
from app.api.auth import router as auth_router
from app.api.datasets import router as datasets_router
from app.api.demo import router as demo_router
from app.api.forecasts import router as forecasts_router

# Initialize database schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    description="RevCast Monthly Revenue Forecasting API with Deep Learning & Model X-Ray."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(datasets_router, prefix=settings.API_V1_STR)
app.include_router(demo_router, prefix=settings.API_V1_STR)
app.include_router(forecasts_router, prefix=settings.API_V1_STR)

@app.get("/health")
def health_check():
    return {"status": "ok", "project": settings.PROJECT_NAME, "version": "1.0.0"}

@app.get("/")
def root():
    return {"message": "Welcome to RevCast Revenue Forecasting API", "docs": "/docs"}
