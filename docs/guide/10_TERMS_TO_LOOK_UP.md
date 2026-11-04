# 10 — Terms to Look Up

Whenever you encounter a concept in RevCast that you want to explore more deeply, use this index. Every term is categorized with a one-line reminder of where and how it is used in this project.

---

## 1. Machine Learning & Forecasting Terms

- **LSTM (Long Short-Term Memory):** Recurrent neural network with memory gates; used in `backend/app/ml/models/lstm.py` to capture sequential patterns across 12 months.
- **GRU (Gated Recurrent Unit):** Streamlined recurrent network with Reset and Update gates; implemented in `backend/app/ml/models/gru.py` as a faster alternative to LSTM.
- **1D-CNN (Temporal Convolutional Network):** Convolutional network using causal dilated filters; implemented in `backend/app/ml/models/cnn.py` to expand receptive field to 15 months.
- **Transformer (PatchTST):** Modern attention architecture; implemented in `backend/app/ml/models/transformer.py` using 3-month patches and multi-head self-attention.
- **Seasonal-Naive:** Classical baseline benchmark; implemented in `backend/app/ml/models/baselines.py` repeating values from 12 months prior.
- **ETS (Exponential Smoothing):** Classical statistical model from statsmodels; implemented in `backend/app/ml/models/baselines.py` balancing trend momentum and annual seasonality.
- **RevIN (Reversible Instance Normalization):** Normalization module in `backend/app/ml/revin.py` that removes and later restores instance mean and standard deviation.
- **Pinball Loss (Quantile Loss):** Asymmetric loss function in `backend/app/ml/losses.py` used to train P10, P50, and P90 uncertainty bounds.
- **Transfer Learning:** Pretraining base weights on thousands of synthetic series in `pretrain.py`, then fine-tuning on the user's specific series in `finetune.py`.
- **Backtesting (Rolling-Origin):** Walk-forward evaluation engine in `backend/app/ml/backtest.py` that measures true out-of-sample accuracy across historical time folds.
- **Early Stopping:** Training callback in `backend/app/ml/train.py` that halts training when validation loss stops improving to prevent overfitting.
- **Overfitting:** When a neural network memorizes past quirks or noise instead of learning generalizable business trends.
- **Forward Hooks:** PyTorch callback listeners registered in `backend/app/ml/xray.py` to extract layer activations for the Model X-Ray.
- **STL Decomposition:** Statistical procedure in `backend/app/ml/explain.py` deconstructing historical revenue into Trend, Seasonal, and Residual components.
- **Permutation Importance:** Feature importance technique in `backend/app/ml/explain.py` measuring sMAPE increase when a driver or lag is shuffled.

---

## 2. Data & Metrics Terms

- **sMAPE (Symmetric Mean Absolute Percentage Error):** Primary percentage accuracy metric calculated in `backend/app/ml/metrics.py` bounded between 0% and 200%.
- **MAE (Mean Absolute Error):** Average dollar error between predictions and ground truth, calculated in `backend/app/ml/metrics.py`.
- **RMSE (Root Mean Squared Error):** Quadratic scoring metric in `backend/app/ml/metrics.py` penalizing large forecast errors heavily.
- **Interval Coverage:** Percentage of actual numbers that fall inside the P10–P90 band (target ~80%), computed in `backend/app/ml/metrics.py`.
- **Look-back Window ($L$):** Number of consecutive past months (default $L=12$) fed into the model; framed in `backend/app/ml/data/loaders.py`.
- **Forecast Horizon ($H$):** Number of future months predicted simultaneously (default $H=12$); defined in `backend/app/schemas/forecast.py`.
- **MAD (Median Absolute Deviation):** Robust statistical dispersion metric used in `backend/app/services/cleaning.py` to detect revenue outliers.
- **Winsorization:** Outlier treatment option in `backend/app/services/cleaning.py` capping extreme revenue spikes at the $3.5\times\text{MAD}$ threshold.
- **CSV (Comma-Separated Values):** Plain text spreadsheet file format accepted by the upload endpoint in `backend/app/api/datasets.py`.

---

## 3. Backend & Database Terms

- **FastAPI:** Modern asynchronous Python web framework running the server in `backend/app/main.py`.
- **API (Application Programming Interface):** The set of 20 REST endpoints defined under `/api/v1` connecting frontend requests to backend logic.
- **JWT (JSON Web Token):** Encrypted authorization token issued upon login in `backend/app/core/security.py` and validated on protected routes.
- **bcrypt:** Cryptographic hashing algorithm with randomized salt used in `backend/app/core/security.py` to protect user passwords.
- **SQLite:** Lightweight relational database file (`revcast.db`) managed via SQLAlchemy in `backend/app/core/database.py`.
- **ReportLab:** Python PDF document generation library used in `backend/app/services/forecast_service.py` to produce executive reports.
- **Background Tasks:** Asynchronous thread pool worker in `backend/app/api/forecasts.py` executing training jobs without blocking HTTP responses.

---

## 4. Frontend, Design & Motion Terms

- **React 18:** Component-based JavaScript library rendering the web app in `frontend/src/`.
- **Vite:** High-speed frontend build tool and development server configured in `frontend/vite.config.ts`.
- **Tailwind CSS:** Utility-first styling framework configured with our custom color tokens in `frontend/tailwind.config.js`.
- **Recharts:** Composable SVG charting library rendering the hero chart, bar charts, and scatter plots.
- **Lenis:** Smooth momentum scrolling library driving the narrative flow on `frontend/src/pages/Landing.tsx`.
- **Motion (Framer Motion):** Declarative animation library powering slide-over panels and layout transitions.
- **D3.js:** Data-driven document library providing scales and shapes for the Model X-Ray attention matrix heatmap.
- **Odometer:** Animated number ticker component in `frontend/src/components/ui/TickerStrip.tsx` that smoothly counts up revenue deltas.
- **Tabular Numerals (`tabular-nums`):** Monospaced number styling rule in `tokens.css` ensuring financial numbers stay aligned in columns.

---

## 5. Deployment Terms

- **Docker:** Containerization engine packaging the backend into `backend/Dockerfile` and frontend into `frontend/Dockerfile`.
- **Docker Compose:** Multi-container orchestrator defined in `docker-compose.yml` launching backend and frontend together.
- **CORS (Cross-Origin Resource Sharing):** Security protocol configured in `backend/app/main.py` permitting browser requests between frontend and backend ports.

---

## 6. Ready-to-Paste Prompt for Learning These Terms

Copy and paste the prompt below into ChatGPT, Claude, or any AI assistant whenever you want to learn any term on this list:

```
I am the owner of a monthly revenue forecasting project called RevCast. I have no coding or machine learning background. 

Please explain the following concept to me:
[ INSERT BOLD TERM HERE ]

Please follow these rules:
1. Explain it in plain English using an everyday real-life analogy (like a bakery, school grading, weather, or sports). Keep the analogy to 2 sentences.
2. Tell me what role it plays in RevCast: why does RevCast use it instead of doing something simpler?
3. What is the one thing I should remember about it when talking to clients or technical interviewers?
4. Keep the explanation under 250 words, friendly and simple.
```
