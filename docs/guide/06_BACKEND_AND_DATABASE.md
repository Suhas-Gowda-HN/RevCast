# 06 — Backend and Database

The backend is RevCast's engine room. Built with **FastAPI** (Python 3.11+) and backed by an **SQLite** database, it handles file cleaning, executes machine learning training in background threads, and serves structured JSON endpoints.

---

## 1. Complete API Endpoints Catalog

Every endpoint lives under the prefix `/api/v1`.

### Authentication Endpoints (`backend/app/api/auth.py`)

#### 1. `POST /api/v1/auth/register`
- **What it does:** Creates a new user account with an encrypted password.
- **Request Body:**
  ```json
  { "email": "owner@cafe.com", "password": "SecretPassword123!" }
  ```
- **Returns:** An encrypted **JWT** access badge and user details:
  ```json
  { "access_token": "eyJhbGciOi...", "token_type": "bearer", "user": { "id": "uuid-1", "email": "owner@cafe.com" } }
  ```

#### 2. `POST /api/v1/auth/login`
- **What it does:** Verifies email and password; returns an access token.

#### 3. `GET /api/v1/auth/me`
- **What it does:** Returns the profile of the currently logged-in user.

---

### Demo Datasets Endpoints (`backend/app/api/demo.py`)

#### 4. `GET /api/v1/demo-datasets`
- **What it does:** Lists the 3 built-in benchmark datasets (`tutor`, `cafe`, `enterprise`) with their row counts and descriptions.

#### 5. `POST /api/v1/demo-datasets/{key}/load`
- **What it does:** Copies one of the built-in demo CSVs into the current user's personal account and runs the data-cleaning audit.

---

### Dataset Management Endpoints (`backend/app/api/datasets.py`)

#### 6. `POST /api/v1/datasets`
- **What it does:** Receives an uploaded CSV file (up to 5 MB), inspects dates and revenue, aggregates multiple rows per month, flags outliers, and returns a quality report.
- **Request:** `multipart/form-data` with `file: sales.csv`.
- **Returns:**
  ```json
  {
    "id": "ds-123",
    "name": "Sales",
    "n_rows": 48,
    "freq": "M",
    "start_date": "2021-01-01",
    "end_date": "2024-12-01",
    "quality_report": {
      "passed": true,
      "outlier_count": 0,
      "checks": [
        { "name": "Date Parsing", "passed": true, "message": "All dates parsed successfully." }
      ]
    }
  }
  ```

#### 7. `GET /api/v1/datasets`
- **What it does:** Returns all datasets belonging to the logged-in user.

#### 8. `GET /api/v1/datasets/{id}`
- **What it does:** Returns details and quality report for a single dataset.

#### 9. `PATCH /api/v1/datasets/{id}/mapping`
- **What it does:** Saves custom column choices (e.g. which column is Revenue) and cleaning options (Keep raw vs Winsorize outliers).

#### 10. `DELETE /api/v1/datasets/{id}`
- **What it does:** Deletes the dataset record, uploaded CSV file, and all associated forecast jobs from the server.

---

### Forecasting & X-Ray Endpoints (`backend/app/api/forecasts.py`)

#### 11. `POST /api/v1/datasets/{id}/forecast`
- **What it does:** Launches a background forecasting job on the dataset.
- **Request Body:**
  ```json
  { "horizon": 12, "models": ["seasonal_naive", "ets", "lstm", "gru", "cnn", "transformer"] }
  ```
- **Returns:** `{"id": "job-789", "status": "queued", "progress": 0}`.

#### 12. `GET /api/v1/jobs/{id}`
- **What it does:** Returns live job progress ($0\%$ to $100\%$) and the current stage name (e.g. `"Training and evaluating TRANSFORMER"`).

#### 13. `GET /api/v1/forecasts/{id}`
- **What it does:** Returns the complete forecasting payload: history points, per-model forecasts ($P_{10}, P_{50}, P_{90}$), rolling backtest metrics, and leaderboard rankings.

#### 14. `POST /api/v1/forecasts/{id}/scenario`
- **What it does:** Re-evaluates forward predictions using modified driver values without retraining.
- **Request Body:**
  ```json
  { "driver_changes": { "promo": [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0] } }
  ```
- **Returns:** Adjusted totals, percentage delta, and scenario forecast points.

#### 15. `GET /api/v1/forecasts/{id}/export.csv`
- **What it does:** Streams a clean, formatted CSV download of the 12-month predictions. Supports dual authentication via `Authorization: Bearer <token>` header or `?token=<token>` query parameter for direct browser downloads.

#### 16. `GET /api/v1/forecasts/{id}/report.pdf`
- **What it does:** Generates and streams a ReportLab executive PDF summary report with the leaderboard, 12-month forecasts, narrative briefing, and demo disclaimer notice. Supports dual authentication via `Authorization: Bearer <token>` header or `?token=<token>` query parameter.

#### 17. `GET /api/v1/forecasts/{id}/xray`
- **What it does:** Returns the Model X-Ray payload (Station 1 to 4: lookback window, RevIN stats, gate activations, and attention matrices).

#### 18. `GET /api/v1/forecasts/{id}/training-trace`
- **What it does:** Returns Station 5 and 6 data: per-epoch loss curves and forecast morph snapshots.

#### 19. `GET /api/v1/forecasts/{id}/transfer`
- **What it does:** Returns Station 7 data: zero-shot base error vs fine-tuned error.

#### 20. `GET /api/v1/glossary`
- **What it does:** Returns the complete versioned JSON dictionary containing "Simple" and "Engineer" definitions for every term.

---

## 2. The Database Schema (SQL Tables)

The database structure is defined in `backend/app/core/models.py`:

```
 [ users ]
    │ 1-to-many
    ▼
 [ datasets ]
    │ 1-to-many
    ▼
 [ forecast_jobs ]
    │ 1-to-many
    ▼
 [ forecasts ]
```

### Table 1: `users`
- `id` (String UUID): Unique ID.
- `email` (String): User's email address (unique).
- `password_hash` (String): Secure hashed password scrambled with **bcrypt**.
- `created_at` (DateTime): Account registration timestamp.

### Table 2: `datasets`
- `id` (String UUID): Unique dataset ID.
- `user_id` (ForeignKey to users): Ensures users only see their own files.
- `name` (String): Display name of the file (e.g. "Cafe Bella Vista").
- `persona` (String): "tutor", "cafe", "enterprise", or "custom".
- `n_rows` (Integer): Number of clean monthly rows.
- `freq` (String): Time frequency (defaults to "M" for monthly).
- `start_date` / `end_date` (String): Beginning and ending dates.
- `schema_json` (Text): Detected columns (Date, Revenue, Drivers, Currency).
- `quality_json` (Text): Data-quality audit checklist and outlier counts.
- `file_path` (String): Path to the saved CSV file on disk.

### Table 3: `forecast_jobs`
- `id` (String UUID): Unique job ID.
- `dataset_id` (ForeignKey to datasets).
- `horizon` (Integer): How many future months to forecast (1 to 12).
- `models_json` (Text): List of model names requested.
- `status` (String): `"queued"`, `"running"`, `"done"`, or `"failed"`.
- `progress` (Integer): 0 to 100 percentage integer for the UI progress bar.
- `stage` (String): Text description of the current task.
- `error` (Text, nullable): Error message if something went wrong.

### Table 4: `forecasts`
- `id` (String UUID): Unique forecast ID.
- `job_id` (ForeignKey to forecast_jobs).
- `series_id` (String): Series name (defaults to "total").
- `best_model` (String): The winning model key (e.g. "transformer").
- `leaderboard_json` (Text): Full rankings, sMAPEs, MAEs, and coverage scores.
- `forecast_json` (Text): Historical points and per-model future quantile predictions.
- `backtest_json` (Text): Fold-by-fold predictions, scatter points, residuals, and STL decomposition.
- `importance_json` (Text): Permutation feature importance percentages.
- `narrative_text` (Text): Plain-English editorial briefing text.
- `xray_json` (Text): Activations, gates, and attention maps for Stations 1–4.
- `training_trace_json` (Text): Loss curves and per-epoch snapshots for Stations 5–6.
- `transfer_json` (Text): Pretrained zero-shot vs fine-tuned comparison for Station 7.

---

## 3. How a Forecast Job Runs (Step-by-Step)

When a user clicks "Launch Forecast", `backend/app/services/forecast_service.py` executes:

1. **Job Initialization (0%–10%):** Retrieves the dataset from SQLite, verifies columns, and sets status to `"running"`.
2. **Baselines Evaluation (10%–25%):** Fits **Seasonal-Naive** and **ETS**, running rolling-origin walk-forward backtests.
3. **Deep Learning Fine-Tuning (25%–75%):**
   - For each deep architecture (**LSTM**, **GRU**, **1D-CNN**, **Transformer**), checks for saved pretrained weights in `backend/artifacts/`.
   - Records the zero-shot backtest error before training.
   - Runs fine-tuning on the user's series using AdamW optimizer and Pinball Loss.
   - Captures snapshot predictions at every epoch for the X-Ray timeline.
   - Runs post-tuning backtest to record final out-of-sample sMAPE.
4. **Explainability & Model X-Ray Extraction (75%–90%):**
   - Attaches PyTorch hooks to extract internal memory gates, receptive fields, and multi-head attention weights.
   - Computes **STL decomposition** (Trend, Seasonality, Residuals).
   - Computes permutation feature and lag importance.
5. **Briefing & Persistence (90%–100%):**
   - Assembles the factual summary numbers and generates the financial briefing text.
   - Saves all records into the `forecasts` table and marks the job status as `"done"`.

---

## 4. Security & Privacy in Plain Words

- **Passcodes are never stored as plain text:** Passwords are mathematically scrambled using **bcrypt** with randomized salt.
- **Data Isolation:** Every database query strictly filters by `user_id`. One user can never see or touch another user's files.
- **Upload Guards:** Uploads are strictly limited to CSV format and capped at 5 MB to prevent server abuse.
- **Privacy Assurance:** User data stays local. Nothing is sent to third-party language models unless an Anthropic API key is deliberately supplied in the environment.
