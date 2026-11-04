import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_api_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

def test_api_auth_and_demo_forecast_flow():
    # 1. Register user
    email = "analyst@revcast.test"
    password = "SecurePassword123!"
    reg_res = client.post("/api/v1/auth/register", json={"email": email, "password": password})
    if reg_res.status_code == 400:
        # Already exists, login
        login_res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
        token = login_res.json()["access_token"]
    else:
        assert reg_res.status_code == 200
        token = reg_res.json()["access_token"]
        
    headers = {"Authorization": f"Bearer {token}"}
    
    # 2. List demo datasets
    demos_res = client.get("/api/v1/demo-datasets")
    assert demos_res.status_code == 200
    demos = demos_res.json()
    assert len(demos) == 3
    
    # 3. Load tutor demo dataset
    load_res = client.post("/api/v1/demo-datasets/tutor/load", headers=headers)
    assert load_res.status_code == 200
    dataset_data = load_res.json()
    dataset_id = dataset_data["id"]
    assert dataset_data["n_rows"] == 36
    
    # 4. Trigger forecast job (fast with seasonal_naive and ets)
    fc_res = client.post(
        f"/api/v1/datasets/{dataset_id}/forecast",
        json={"horizon": 12, "models": ["seasonal_naive", "ets"]},
        headers=headers
    )
    assert fc_res.status_code == 200
    job_id = fc_res.json()["id"]
    
    # Wait/check job status
    job_status_res = client.get(f"/api/v1/jobs/{job_id}", headers=headers)
    assert job_status_res.status_code == 200
    assert job_status_res.json()["status"] in ["queued", "running", "done"]

def test_glossary_endpoint():
    res = client.get("/api/v1/glossary")
    assert res.status_code == 200
    terms = res.json()["terms"]
    assert "revin" in terms
    assert "attention" in terms

def test_forecast_export_pdf_and_csv_auth_modes():
    from app.core.database import SessionLocal
    from app.core.models import Forecast, User
    from app.core.security import create_access_token

    db = SessionLocal()
    forecast = db.query(Forecast).first()
    assert forecast is not None, "Need at least one forecast in database"
    user_id = forecast.job.dataset.user_id
    token = create_access_token(user_id)

    # 1. Unauthenticated request should fail with 401
    unauth_res = client.get(f"/api/v1/forecasts/{forecast.id}/report.pdf")
    assert unauth_res.status_code == 401

    # 2. Header authentication should return 200 PDF
    header_res = client.get(
        f"/api/v1/forecasts/{forecast.id}/report.pdf",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert header_res.status_code == 200
    assert "application/pdf" in header_res.headers.get("content-type", "")
    assert header_res.content.startswith(b"%PDF")

    # 3. Query parameter authentication (?token=...) should also return 200 PDF
    query_res = client.get(f"/api/v1/forecasts/{forecast.id}/report.pdf?token={token}")
    assert query_res.status_code == 200
    assert "application/pdf" in query_res.headers.get("content-type", "")
    assert query_res.content.startswith(b"%PDF")

    # 4. CSV export via query parameter should return 200 CSV
    csv_res = client.get(f"/api/v1/forecasts/{forecast.id}/export.csv?token={token}")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers.get("content-type", "")
    assert b"Date,Forecast_P10" in csv_res.content
