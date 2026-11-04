# RevCast — Monthly Revenue Forecasting Platform
### Build specification for an AI coding agent (Antigravity)

> **Agent instructions (read first)**
> 1. Build this project phase by phase (Section 13). Finish and verify each phase before starting the next.
> 2. After every phase: run the tests, run the app, and state what you verified. Do not claim something works without running it.
> 3. **Never fabricate metrics.** All numbers shown in the UI or README must come from real training/evaluation runs.
> 4. Keep the code clean, typed, commented in plain English. This is a student deep learning project: the ML code must be readable and every DL component must be implemented explicitly in PyTorch (no AutoML black boxes, no "one-line" forecasting libraries for the deep models).
> 5. Fix random seeds everywhere (`seed=42`) for reproducibility.
> 6. If something in this spec is ambiguous, choose the simplest option that satisfies the acceptance criteria and note the decision in `docs/DECISIONS.md`.

---

## 1. Product overview

**RevCast** is a web platform where anyone with monthly revenue data uploads a CSV and receives:
- a forecast for the next 1–12 months with an uncertainty band,
- dashboards and visuals explaining their past and future revenue,
- a comparison of several models (deep learning vs classical baselines),
- what-if scenarios,
- a plain-English explanation of the forecast,
- exportable reports (PDF/CSV).

**Who uses it (personas, all must work without ML knowledge):**
| Persona | Example data | Typical history |
|---|---|---|
| Teacher / tutor / freelancer | monthly tuition fees | 12–36 months |
| Small business owner | cafe/shop monthly sales | 24–60 months |
| Enterprise analyst | revenue by product/region | 36–120 months, many series |

**Core technical challenge (must be handled explicitly):** a single user's monthly history is *short* (often under 36 points), which is too little to train a deep network from scratch. Solution: **pretrain one global model on thousands of public monthly series, then fine-tune on the user's own data (transfer learning)**, and always compare against classical baselines. Be honest in the UI when the deep model does not beat the baseline.

## 2. Features

### Must have (MVP)
1. Register / login (JWT).
2. CSV upload with column mapping wizard and a data-quality report.
3. Automatic cleaning (missing months, outliers flagged, daily/weekly rows aggregated to monthly).
4. Forecast job: horizon 1–12 months, three quantiles (P10, P50, P90).
5. Models: Seasonal-Naive, ETS/ARIMA (baselines) + LSTM, GRU, 1D-CNN (TCN-style), Transformer (PatchTST-lite).
6. Rolling-origin backtest + model leaderboard; best model auto-selected.
7. Dashboard with KPI cards and all visuals in Section 9.
8. What-if scenario tool (for series with external drivers).
9. Export: forecast CSV and PDF summary report.
10. Three built-in demo datasets (one per persona) so a visitor can try without uploading.

### Should have
11. Multi-series support (`series_id` column; group selector; enterprise roll-up total).
12. LLM-written plain-English insight (optional; only if `ANTHROPIC_API_KEY` is set; otherwise a template-based summary).
13. Dark/light mode, mobile-responsive layout.

### Non-goals
Payments, multi-tenant billing, real-time streaming data, daily/weekly forecasting.

## 3. Tech stack
- **Backend:** Python 3.11, FastAPI, Pydantic v2, SQLAlchemy + SQLite (Postgres-ready via env var), pandas, numpy, scikit-learn (metrics only), statsmodels (baselines), **PyTorch (CPU)** for all deep models, ReportLab or WeasyPrint for PDF.
- **Frontend:** React 18 + Vite + TypeScript, Tailwind CSS, Recharts (charts), TanStack Query, React Router.
- **Jobs:** FastAPI `BackgroundTasks` or a simple in-process thread-pool worker (no Celery). Jobs have status: `queued | running | done | failed` with a progress percentage.
- **Packaging:** `docker-compose.yml` (backend + frontend), plus plain `make dev` instructions.
- **Tests:** pytest (backend), Vitest (frontend, light).

## 4. Repository layout
```
revcast/
├── README.md
├── docker-compose.yml
├── Makefile
├── docs/
│   ├── DECISIONS.md
│   └── ML_NOTES.md            # explain every model in plain English
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/               # routers: auth, datasets, forecasts, demo
│   │   ├── core/              # config, security, db
│   │   ├── schemas/           # pydantic models
│   │   ├── services/          # ingest, cleaning, jobs, reports, insights
│   │   └── ml/
│   │       ├── data/          # loaders, synthetic generator, windowing
│   │       ├── models/        # lstm.py gru.py cnn.py transformer.py baselines.py
│   │       ├── revin.py       # reversible instance normalisation
│   │       ├── losses.py      # quantile (pinball) loss
│   │       ├── train.py       # train/validate loop, early stopping
│   │       ├── pretrain.py    # global pretraining script
│   │       ├── finetune.py
│   │       ├── backtest.py    # rolling-origin evaluation
│   │       ├── metrics.py
│   │       └── explain.py     # permutation importance
│   ├── artifacts/             # saved model weights, scalers (gitignored)
│   └── tests/
├── frontend/
│   └── src/ (pages/, components/charts/, components/ui/, api/, hooks/)
└── data/
    ├── demo/                  # tutor.csv, cafe.csv, enterprise.csv
    └── README.md              # how to obtain M4 monthly for pretraining
```

## 5. Data specification

### 5.1 Input CSV
Minimum: a date column and a revenue column. Optional: `series_id`, and numeric driver columns (e.g. `promo`, `price`, `customers`, `ad_spend`).
```
date,revenue,promo,price
2023-01-01,40500,0,199
2023-02-01,42200,1,199
```
The wizard auto-detects date and revenue columns and lets the user change them. Accept date formats `YYYY-MM`, `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY` (ask the user to confirm if ambiguous).

### 5.2 Validation and cleaning (return a report object, show it in the UI)
- Parse dates; sort ascending; drop exact duplicate rows; if multiple rows per month, **sum** them (aggregate daily/weekly to monthly).
- Currency symbols and thousands separators stripped from revenue.
- Missing months: fill by linear interpolation if the gap is ≤ 2 months, otherwise mark as `gap` and warn; never silently invent long gaps.
- Outliers: flag using rolling median ± 3.5 × MAD. **Flag, do not delete.** Let the user choose "keep / winsorize".
- Negative revenue allowed (refunds) but warn.
- History length rules:
  - `< 12` months → refuse deep models; offer Seasonal-Naive and ETS only, with a clear message.
  - `12–23` months → zero-shot global model + baselines only (no fine-tuning); show a "low data" badge.
  - `≥ 24` months → full pipeline incl. fine-tuning.
- Never use future information: all scaling statistics computed from the training window only.

### 5.3 Pretraining data (global model)
- Primary: **M4 competition, monthly subset** (~48,000 series). Use a random sample of 5,000 series for speed. `data/README.md` must document how to download it and `pretrain.py` must accept a path.
- Fallback (so the project always runs offline): a **synthetic generator** producing series = trend (linear/damped) + yearly seasonality (random amplitude/phase) + optional promo effects + noise + occasional level shifts. Generate ≥ 3,000 series, length 48–120.
- Demo datasets in `data/demo/` are produced by the same generator with fixed seeds and realistic names/scales (tutor ≈ 20k–60k/month, cafe ≈ 3–8 lakh/month, enterprise = 5 products × 84 months).

## 6. ML specification

### 6.1 Windowing (supervised framing)
- Look-back window `L = 12` (configurable 6–24), forecast horizon `H = 12` (configurable 1–12).
- Sliding window stride 1. Sample = `(x[t-L:t], y[t:t+H])`. **Direct multi-horizon output**: the network predicts all `H` future months in one forward pass (no recursive feeding).
- Per-sample input features (channels): scaled revenue, `sin(2π·month/12)`, `cos(2π·month/12)`, plus any user driver columns (each scaled the same way as revenue, looked up for the future months too when forecasting with scenarios).

### 6.2 RevIN (reversible instance normalisation)
For each input window: subtract the window mean and divide by the window std (+1e-5); the model works in this normalised space; the outputs are de-normalised with the same mean/std. Implement as a PyTorch `nn.Module` in `revin.py` with `norm()` and `denorm()` methods. This lets one global model serve series of completely different magnitudes.

### 6.3 Models (all output shape `[batch, H, 3]` = P10, P50, P90)
| Model | Architecture | Key hyperparameters |
|---|---|---|
| Seasonal-Naive | repeat value from 12 months ago | none |
| ETS / ARIMA | `statsmodels` ETS (additive/multiplicative auto-pick by AIC) | none |
| LSTM | RevIN → 2-layer LSTM → last hidden state → Linear(H×3) | hidden 64, dropout 0.2 |
| GRU | same as LSTM with GRU cells | hidden 64, dropout 0.2 |
| 1D-CNN (TCN-style) | RevIN → 3 causal conv blocks (kernel 3, dilations 1,2,4, ReLU, dropout) → global pooling → Linear(H×3) | channels 32, dropout 0.2 |
| Transformer (PatchTST-lite) | RevIN → patching (patch 3, stride 1) → linear embedding + positional encoding → 2 encoder layers (4 heads) → flatten → Linear(H×3) | d_model 64, ff 128, dropout 0.1 |

Implement each model in its own file with a docstring explaining the idea in plain English and the tensor shapes at each step.

### 6.4 Loss
**Quantile (pinball) loss** averaged over quantiles τ ∈ {0.1, 0.5, 0.9} and all horizons. Add a monotonicity guard so that P10 ≤ P50 ≤ P90 (sort the three outputs along the last axis at inference).

### 6.5 Training recipe
- Optimiser AdamW (lr 1e-3 pretrain / 1e-4 fine-tune, weight decay 1e-4), batch size 128, max 60 epochs pretrain / 30 fine-tune.
- LR scheduler: ReduceLROnPlateau (factor 0.5, patience 3).
- Gradient clipping at 1.0. Early stopping on validation loss, patience 5. Restore best weights.
- Time-ordered splits only (never shuffle across time for validation): last 12 months = validation inside the pretraining series; for the user's series the last `H` months of history = validation.
- Log train/val loss per epoch to JSON (the UI plots it).
- Pretrain once per architecture via `python -m app.ml.pretrain --model lstm` and store weights in `artifacts/`. Fine-tuning runs per user job (freeze nothing; lower lr).

### 6.6 Evaluation
- **Rolling-origin (walk-forward) backtest** on the user's series: start with the first 60% of months (min 18), predict the next `H`, slide forward by 1 month, repeat. Report mean over folds.
- Metrics: **MAE, RMSE, sMAPE, MASE** (seasonal m=12), and **interval coverage** (share of actuals inside P10–P90; target ≈ 80%). Prefer sMAPE over MAPE (MAPE breaks on zeros). Also display MAPE only when no zero actuals.
- **Model selection:** lowest mean sMAPE across folds; ties broken by MAE. If a baseline wins, say so in the UI ("A simple model is enough for your data").
- Always show the leaderboard of all models.

### 6.7 Explainability
- Permutation importance for each input channel and each lag position (shuffle one, measure sMAPE increase on the last backtest fold).
- Transformer: optionally expose attention weights as a heatmap.
- STL decomposition (trend/seasonal/residual) via statsmodels for the Insights page.
- **LLM narrative (optional):** build a JSON of facts (forecast numbers, growth %, best/worst months, top drivers, metrics). Prompt the LLM to write a 120-word summary using **only** the numbers in the JSON. If no API key: use a deterministic template.

### 6.8 Scenarios
For datasets with driver columns: the user edits future driver values (e.g. promo = 1 for next 3 months, price +10%), the backend re-runs inference only (no retraining) and returns a second forecast to overlay on the chart. Show the delta in total revenue.

## 7. Database schema (SQLAlchemy)
- `users(id, email, password_hash, created_at)`
- `datasets(id, user_id, name, persona, n_rows, freq, start_date, end_date, schema_json, quality_json, file_path, created_at)`
- `forecast_jobs(id, dataset_id, horizon, models_json, status, progress, error, created_at, finished_at)`
- `forecasts(id, job_id, series_id, best_model, leaderboard_json, forecast_json, backtest_json, importance_json, loss_curves_json, narrative_text, created_at)`

## 8. API (REST, JSON, `/api/v1`)
| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | JWT auth |
| GET | `/demo-datasets` | list built-in demos; `POST /demo-datasets/{key}/load` copies one to the user |
| POST | `/datasets` | multipart CSV upload → returns detected schema + quality report |
| PATCH | `/datasets/{id}/mapping` | confirm/change column mapping + cleaning options |
| GET/DELETE | `/datasets`, `/datasets/{id}` | list / fetch / remove |
| POST | `/datasets/{id}/forecast` | body `{horizon, models[], series_id?}` → `{job_id}` |
| GET | `/jobs/{id}` | status + progress |
| GET | `/forecasts/{id}` | full results |
| POST | `/forecasts/{id}/scenario` | body `{driver_changes}` → alt forecast |
| POST | `/forecasts/{id}/explain` | narrative text |
| GET | `/forecasts/{id}/export.csv`, `/forecasts/{id}/report.pdf` | downloads |

All endpoints return typed Pydantic responses and clear error messages (e.g. "Need at least 12 monthly rows; found 8.").

## 9. Frontend pages and visuals

**Pages:** Landing (what it does + "Try a demo" buttons) → Auth → Datasets list → Upload wizard (drop zone, column mapping, quality report, cleaning options) → **Forecast workspace** → Compare models → Scenario → Insights → Export.

**Forecast workspace (main dashboard) must contain:**
1. **KPI cards:** next-month forecast, next-12-month total, growth vs same period last year, best model, backtest sMAPE.
2. **Hero chart:** history line + forecast line + shaded P10–P90 band; hover tooltip; toggle to overlay other models.
3. **Seasonality heatmap** (rows = year, columns = month, colour = revenue).
4. **Trend / seasonal / residual** decomposition (3 small stacked charts).
5. **Year-over-year growth** bar chart and **month-over-month change** bars (green/red).
6. **Model leaderboard** (horizontal bars of sMAPE with baseline marked).
7. **Backtest plot:** actual vs predicted per fold + **actual-vs-predicted scatter** with y = x line.
8. **Residual histogram** and residual-over-time chart.
9. **Training curves** (train vs validation loss per epoch) for the selected model, with the early-stopping epoch marked.
10. **Feature/lag importance** bar chart.
11. **Insight panel** with the plain-English summary and any warnings (low data, outliers, baseline wins).
12. Enterprise mode: series selector + stacked-area roll-up chart + table of per-series forecast.

**UX rules:** every chart has a one-line "what this shows" caption for non-technical users; empty/loading/error states everywhere; number formatting with the dataset's currency symbol and thousands separators; accessible colour palette; works at 360 px width.

## 10. Testing and quality
- Unit tests: windowing (no leakage, correct shapes), RevIN round-trip (`denorm(norm(x)) ≈ x`), pinball loss values on hand-computed examples, metrics, cleaning edge cases (gaps, duplicates, bad dates).
- Integration test: upload demo CSV → forecast job → results contain 3 quantiles × H months for each model, with P10 ≤ P50 ≤ P90.
- Backtest sanity test: Seasonal-Naive on a perfectly seasonal synthetic series must give near-zero error.
- Lint: ruff + mypy (backend), eslint + tsc (frontend).

## 11. Security and privacy
Password hashing (bcrypt/argon2), JWT expiry, per-user data isolation on every query, upload size limit 5 MB, CSV only, delete-my-data endpoint, no user data sent to any LLM unless the narrative option is enabled (and then only the aggregated facts JSON).

## 12. Non-functional targets
Upload-to-forecast for a 60-month series on a CPU laptop in **under 3 minutes** (fine-tune capped to the epoch limits above). Pretrained weights loaded once at startup. Progress reported to the UI during the job.

## 13. Build order (phases with acceptance criteria)

**Phase 1 — Skeleton.** Repo, docker-compose, FastAPI health check, React app with routing, Tailwind, auth (register/login). *Accept:* can register, log in, see an empty datasets page.

**Phase 2 — Data pipeline.** CSV upload, mapping wizard, cleaning, quality report, demo dataset generator + 3 demo CSVs. *Accept:* each demo loads and shows a quality report; bad files give friendly errors.

**Phase 3 — Baselines + evaluation.** Seasonal-Naive, ETS, metrics, rolling backtest. *Accept:* backtest on demo data returns metrics; tests pass.

**Phase 4 — Deep learning core.** Windowing, RevIN, quantile loss, LSTM, GRU, CNN, Transformer, train loop. *Accept:* each model overfits a tiny dataset (sanity check), trains on synthetic data with decreasing validation loss, shapes `[B,H,3]`.

**Phase 5 — Pretraining and fine-tuning.** Pretrain script, saved weights, fine-tune on a user series, backtest all models, leaderboard, model selection. *Accept:* full forecast job runs end-to-end from the API and returns real metrics for all models.

**Phase 6 — Dashboard.** Every visual in Section 9 wired to real API data. *Accept:* all 12 items present on the three demo datasets.

**Phase 7 — Scenarios, explainability, insights.** Permutation importance, what-if, narrative (LLM optional + template fallback). *Accept:* changing a driver updates the overlay chart; narrative only uses numbers from the facts JSON.

**Phase 8 — Export and polish.** CSV/PDF export, dark mode, responsive pass, README with screenshots, `docs/ML_NOTES.md`. *Accept:* a new user can follow the README and run everything in under 15 minutes.

## 14. Deliverables checklist
- [ ] Running app (frontend + backend) via docker-compose and via local dev
- [ ] Pretrained weights for LSTM, GRU, CNN, Transformer (or the exact command to produce them)
- [ ] `results/` folder with real backtest tables and plots from the three demo datasets (saved automatically by a script `python -m app.ml.run_benchmarks`)
- [ ] `docs/ML_NOTES.md` explaining every model and every hyperparameter in plain English
- [ ] README with setup, usage, architecture diagram, known limitations
