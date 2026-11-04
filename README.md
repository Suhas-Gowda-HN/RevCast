# RevCast — Monthly Revenue Forecasting Platform

[![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.13-blue.svg)](https://python.org)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.15%20CPU-EE4C2C.svg)](https://pytorch.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.162-009688.svg)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF.svg)](https://vitejs.dev)
[![Design](https://img.shields.io/badge/Style-Financial%20Editorial-E4491C.svg)](#1-design-direction-financial-editorial)

RevCast is a web platform where anyone with monthly revenue data uploads a CSV and receives calibrated multi-horizon probabilistic forecasts, rolling-origin backtest leaderboards comparing classical baselines against deep neural networks, what-if scenario simulations, and a transparent **Model X-Ray** that reveals the inner computations of the trained neural network.

---

## 1. Key Features

- **Direct Multi-Horizon Probabilistic Forecasting ($H=1..12$ months):** Predicts conservative floor ($P_{10}$), expected median ($P_{50}$), and optimistic ceiling ($P_{90}$) simultaneously with an 80% uncertainty band.
- **Reversible Instance Normalization (RevIN):** Normalizes each historical lookback window $(L=12)$ with its instance mean and standard deviation, allowing a single neural model to serve ₹30k freelancers and ₹80 lakh businesses equally.
- **Classical vs Deep Learning Honest Leaderboard:** Evaluates Seasonal-Naive, ETS (Holt-Winters), LSTM, GRU, 1D-CNN (TCN), and PatchTST Transformer side-by-side using rolling-origin walk-forward backtesting. If a classical baseline wins on short histories, RevCast states it plainly.
- **Model X-Ray (Deep Learning Visualizer):** 7 interactive stations showing the exact computations of your trained model:
  1. *Look-back Window Framing* ($L=12$)
  2. *RevIN & Cyclic Month Signals* ($\sin/\cos$)
  3. *Network Gates & Attention* (LSTM/GRU gate activations, 1D-CNN dilated convolutions, PatchTST self-attention matrix)
  4. *Three Answers at Once* (Quantile heads & coverage)
  5. *Pinball Loss & Convergence* (Interactive loss calculator + real training/validation curves)
  6. *Training Replay* (Epoch scrubber morphing forecast from epoch 1 to final best epoch)
  7. *Transfer Learning & Honest Scoreboard* (Zero-shot vs fine-tuned error reduction)
- **Financial Editorial Visual Language:** Styled like a financial newspaper crossed with an instrument panel. Warm paper (`#F4EFE6`), deep ink (`#16130F`), hairline rules, and a single accent signal orange (`#E4491C`). Zero generic purple gradients or AI buzzwords.
- **What-If Scenario Simulation:** Instant forward vector inference recalculating forecasts when modifying promotional campaigns, pricing, or ad budgets.
- **Executive Export:** One-click downloads of forecast CSVs and ReportLab executive PDF summary reports.

---

## 2. Benchmark Results on Built-In Demo Datasets

Evaluated using rolling-origin walk-forward backtest ($H=12$ months):

### Tutor (Freelancer, 36 Months)
*Winning Model:* **ETS (Holt-Winters Baseline)** — sMAPE **11.46%**
> *Verdict:* On shorter series under 36 months, classical exponential smoothing outperforms deep networks. RevCast explicitly highlights the baseline victory.

### Cafe Bella Vista (Small Business, 48 Months)
*Winning Model:* **PatchTST Transformer** — sMAPE **8.95%**
> *Verdict:* The Transformer's multi-head self-attention captured non-linear footfall and holiday spikes, delivering a 39.8% error reduction over naive methods.

### Enterprise SaaS Suite (Multi-Series, 84 Months)
*Winning Model:* **ETS (Holt-Winters)** — sMAPE **4.35%**

Full benchmark tables and plots are recorded in `results/benchmarks.md`.

---

## 3. Quickstart & Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+

### Setup & Run

1. **Clone and install dependencies:**
   ```bash
   # Create virtual environment and install backend dependencies
   python3 -m venv .venv
   source .venv/bin/activate
   pip install --upgrade pip
   pip install torch fastapi uvicorn pydantic pydantic-settings sqlalchemy pandas numpy scikit-learn statsmodels python-multipart "python-jose[cryptography]" passlib bcrypt reportlab httpx pytest

   # Install frontend dependencies
   cd frontend
   npm install
   cd ..
   ```

2. **Generate demo datasets & pretrain base weights:**
   ```bash
   # Generate Tutor, Cafe, Enterprise CSVs in data/demo/
   PYTHONPATH=backend .venv/bin/python -m app.ml.data.synthetic

   # Pretrain base neural network weights
   PYTHONPATH=backend .venv/bin/python -m app.ml.pretrain --series 50 --epochs 10

   # Run automated benchmark evaluation
   PYTHONPATH=backend .venv/bin/python -m app.ml.run_benchmarks
   ```

3. **Start Servers:**
   - **Backend API:**
     ```bash
     PYTHONPATH=backend .venv/bin/uvicorn app.main:app --reload --port 8000
     ```
   - **Frontend App:**
     ```bash
     cd frontend && npm run dev
     ```
   - Open **`http://localhost:5173`** in your browser.

4. **Run Tests:**
   ```bash
   PYTHONPATH=backend .venv/bin/pytest backend/tests/
   cd frontend && npm run build
   ```

---

## 4. Docker Deployment

Launch both backend and frontend via Docker Compose:
```bash
docker-compose up --build
```
- Web Application: `http://localhost:5173`
- API Documentation: `http://localhost:8000/docs`

---

## 5. Architectural Directory Layout

```
├── docs/
│   ├── CREDITS.md             # Open-source attributions and licenses
│   ├── DECISIONS.md           # Architecture, UX, and ML decisions
│   └── ML_NOTES.md            # Deep mathematical derivations and formulas
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI entrypoint, routes, CORS
│   │   ├── api/               # auth, datasets, demo, forecasts
│   │   ├── core/              # config, database, models, security
│   │   ├── schemas/           # Pydantic schemas
│   │   ├── services/          # cleaning, forecast worker, PDF generator
│   │   └── ml/
│   │       ├── data/          # windowing, synthetic generator
│   │       ├── models/        # lstm, gru, cnn, transformer, baselines
│   │       ├── revin.py       # Reversible Instance Normalization
│   │       ├── losses.py      # Multi-horizon Pinball Loss
│   │       ├── train.py       # AdamW training loop & snapshot recorder
│   │       ├── backtest.py    # Rolling-origin walk-forward evaluation
│   │       ├── xray.py        # Forward hook activation collector
│   │       ├── pretrain.py    # Multi-series pretraining script
│   │       ├── finetune.py    # Target series fine-tuning routine
│   │       └── run_benchmarks.py # Benchmark suite & demo-xray export
│   └── tests/                 # Core ML, X-Ray, and API integration tests
├── frontend/
│   ├── src/
│   │   ├── api/               # Typed client & API fetchers
│   │   ├── components/ui/     # Figure, Stat, Ledger, Rule, TickerStrip
│   │   ├── features/xray/     # 7-station Model X-Ray panel and toggle
│   │   ├── pages/             # Landing, Auth, Datasets, Upload, Workspace, Scenario, Design
│   │   └── styles/            # tokens.css (Financial Editorial palette)
└── data/
    └── demo/                  # tutor.csv, cafe.csv, enterprise.csv
```
