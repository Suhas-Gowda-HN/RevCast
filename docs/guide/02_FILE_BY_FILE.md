# 02 — File-by-File Walkthrough

This document explains every important folder and file in the RevCast project. Files are marked with one of three safety badges:
- `🟢 SAFE TO EDIT` — Changing this will not break the system. Great for text, colors, and settings.
- `🟡 EDIT WITH CARE` — Has math or database code. Test after editing.
- `🔴 DON'T TOUCH` — Auto-generated, pre-compiled, or very fragile. Leave as is unless you know exactly what you are doing.

---

## 1. Root Folder Files

```
Revenue_prediction_project/
├── Makefile                 🟢 SAFE TO EDIT
├── README.md                🟢 SAFE TO EDIT
├── REVCAST_BUILD_SPEC.md    🟢 SAFE TO EDIT
├── REVCAST_UI_MOTION_XRAY_SPEC.md 🟢 SAFE TO EDIT
├── docker-compose.yml       🟡 EDIT WITH CARE
└── revcast.db               🔴 DON'T TOUCH (Database File)
```

### `Makefile` 🟢 SAFE TO EDIT
- **What it is for:** A list of shortcut commands for your terminal so you don't have to remember long Python strings.
- **What goes in / comes out:** You type a short command like `make test`; it runs the full test suite.
- **Who it talks to:** It runs scripts in `backend/` and `frontend/`.
- **Touch this if you want to:** Add your own handy shortcuts or change default port numbers.

### `README.md` 🟢 SAFE TO EDIT
- **What it is for:** The main introduction page seen on GitHub or by developers opening the project.
- **What goes in / comes out:** Text documentation explaining features, installation, and benchmarks.
- **Who it talks to:** Nobody; it is purely documentation for humans.
- **Touch this if you want to:** Update project descriptions or add your own team credits.

### `REVCAST_BUILD_SPEC.md` & `REVCAST_UI_MOTION_XRAY_SPEC.md` 🟢 SAFE TO EDIT
- **What they are for:** The original engineering design and addendum prompt instructions that created RevCast.
- **Touch this if you want to:** Re-read the initial requirements or historical guidelines.

### `docker-compose.yml` 🟡 EDIT WITH CARE
- **What it is for:** Configures **Docker** (a tool that packs the whole program into two virtual containers so it runs the same on any computer).
- **What goes in / comes out:** Coordinates the Python backend container and the Nginx frontend container.
- **Who it talks to:** `backend/Dockerfile` and `frontend/Dockerfile`.
- **Touch this if you want to:** Change the outside web ports (e.g. from 5173 to 80) for production hosting.

### `revcast.db` 🔴 DON'T TOUCH
- **What it is for:** The live SQLite database file storing saved users, uploaded datasets, and forecast records.
- **Touch this if you want to:** Do not touch manually. If deleted, the backend will simply create a brand-new empty one on the next launch.

---

## 2. Documentation Folder (`docs/`)

```
docs/
├── CREDITS.md               🟢 SAFE TO EDIT
├── DECISIONS.md             🟢 SAFE TO EDIT
├── ML_NOTES.md              🟢 SAFE TO EDIT
└── guide/                   🟢 SAFE TO EDIT (This Guide)
```

- **`docs/CREDITS.md` 🟢:** Lists all borrowed open-source libraries (PyTorch, Lucide, Recharts, Fontsource) with their official software licenses.
- **`docs/DECISIONS.md` 🟢:** Explains the engineering choices made during development (like why direct multi-horizon heads were picked instead of recursive feeding).
- **`docs/ML_NOTES.md` 🟢:** Mathematical formulas for **RevIN**, **quantile loss**, and attention matrices.

---

## 3. Sample and Demo Data (`data/demo/`)

```
data/
├── README.md                🟢 SAFE TO EDIT
└── demo/
    ├── tutor.csv            🟢 SAFE TO EDIT
    ├── cafe.csv             🟢 SAFE TO EDIT
    └── enterprise.csv       🟢 SAFE TO EDIT
```

- **`data/demo/tutor.csv` 🟢:** 36 monthly rows of private tuition earnings, sessions count, and discount events.
- **`data/demo/cafe.csv` 🟢:** 48 monthly rows of cafe sales with footfall and average ticket spend.
- **`data/demo/enterprise.csv` 🟢:** 84 monthly rows covering 5 different software products, advertising budget, and sales headcount.
- **Touch this if you want to:** Inspect how a clean CSV should look, or replace them with your own numbers.

---

## 4. Benchmark Results (`results/`)

```
results/
├── benchmarks.md            🟢 SAFE TO EDIT
└── benchmarks.json          🟢 SAFE TO EDIT
```

- **What they are for:** Real, non-fabricated backtest scorecards saved automatically by running `python -m app.ml.run_benchmarks`. Contains exact error percentages and winner crowns for all 3 demo datasets.

---

## 5. Backend Server (`backend/app/`)

```
backend/
├── Dockerfile               🟡 EDIT WITH CARE
├── app/
│   ├── main.py              🟡 EDIT WITH CARE
│   ├── core/
│   │   ├── config.py        🟢 SAFE TO EDIT
│   │   ├── database.py      🟡 EDIT WITH CARE
│   │   ├── models.py        🟡 EDIT WITH CARE
│   │   └── security.py      🟡 EDIT WITH CARE
│   ├── schemas/
│   │   ├── auth.py          🟢 SAFE TO EDIT
│   │   ├── dataset.py       🟢 SAFE TO EDIT
│   │   └── forecast.py      🟢 SAFE TO EDIT
│   ├── services/
│   │   ├── cleaning.py      🟡 EDIT WITH CARE
│   │   └── forecast_service.py 🟡 EDIT WITH CARE
│   ├── api/
│   │   ├── auth.py          🟡 EDIT WITH CARE
│   │   ├── datasets.py      🟡 EDIT WITH CARE
│   │   ├── demo.py          🟢 SAFE TO EDIT
│   │   └── forecasts.py     🟡 EDIT WITH CARE
│   └── ml/                  (Machine Learning Subfolder - See Next Section)
└── tests/                   (Backend Tests - See Section 7)
```

### Core Configuration & Database
- **`core/config.py` 🟢 SAFE TO EDIT:** Holds secret keys, folder paths, and token expiration times.
  - *Touch this if you want to:* Change where uploads are stored or paste an optional Anthropic API key for AI summaries.
- **`core/database.py` 🟡 EDIT WITH CARE:** Connects Python to the SQLite database.
- **`core/models.py` 🟡 EDIT WITH CARE:** Defines the 4 database tables (`User`, `Dataset`, `ForecastJob`, `Forecast`).
- **`core/security.py` 🟡 EDIT WITH CARE:** Has the password scrambler (**bcrypt**) and creates **JWT** security badges for logged-in users.
- **`main.py` 🟡 EDIT WITH CARE:** The front door of the server. It connects all the sub-routers and allows the browser to connect across local ports.

### Schemas (`backend/app/schemas/`) 🟢 SAFE TO EDIT
These files define the strict rules for what information is allowed to enter or leave the server:
- **`schemas/auth.py`:** Rules for email and password inputs.
- **`schemas/dataset.py`:** Rules for column mapping choices and data health checklists.
- **`schemas/forecast.py`:** Rules for leaderboard entries, scenario sliders, and forecast points.

### Services (`backend/app/services/`)
- **`services/cleaning.py` 🟡 EDIT WITH CARE:** The cleaning station. Parses dates, strips `₹` and commas, interpolates 1 or 2 missing months, and flags statistical spikes using **MAD** (Median Absolute Deviation).
- **`services/forecast_service.py` 🟡 EDIT WITH CARE:** The kitchen worker. Takes a forecast job, runs the models one by one, logs percentage progress (0% to 100%), extracts the Model X-Ray numbers, and writes the downloadable PDF summary using **ReportLab**.

### API Routes (`backend/app/api/`)
- **`api/auth.py` 🟡:** Handles `/api/v1/auth/register` and `/api/v1/auth/login`.
- **`api/datasets.py` 🟡:** Handles file uploading, column mapping updates, and dataset deletion.
- **`api/demo.py` 🟢:** Delivers the 3 built-in demo datasets so visitors can try the site in one click.
- **`api/forecasts.py` 🟡:** The big dispatch station. Handles `/forecast`, `/scenario`, `/export.csv`, `/report.pdf`, `/xray`, `/training-trace`, and `/glossary`.

---

## 6. Machine Learning Engine (`backend/app/ml/`)

```
backend/app/ml/
├── revin.py                 🟡 EDIT WITH CARE
├── losses.py                🟡 EDIT WITH CARE
├── metrics.py               🟢 SAFE TO EDIT
├── train.py                 🟡 EDIT WITH CARE
├── backtest.py              🟡 EDIT WITH CARE
├── explain.py               🟢 SAFE TO EDIT
├── pretrain.py              🟡 EDIT WITH CARE
├── finetune.py              🟡 EDIT WITH CARE
├── xray.py                  🟡 EDIT WITH CARE
├── glossary.json            🟢 SAFE TO EDIT
├── run_benchmarks.py        🟢 SAFE TO EDIT
├── data/
│   ├── loaders.py           🟡 EDIT WITH CARE
│   └── synthetic.py         🟢 SAFE TO EDIT
└── models/
    ├── baselines.py         🟢 SAFE TO EDIT
    ├── lstm.py              🟡 EDIT WITH CARE
    ├── gru.py               🟡 EDIT WITH CARE
    ├── cnn.py               🟡 EDIT WITH CARE
    └── transformer.py       🟡 EDIT WITH CARE
```

- **`ml/revin.py` 🟡:** The Reversible Instance Normalizer module. Scales numbers so small and big businesses look the same to the model, then scales the answers back to currency.
- **`ml/losses.py` 🟡:** The **Pinball Loss** scoring formula that trains the model to produce low (**P10**), middle (**P50**), and high (**P90**) uncertainty bands. Also sorts them so the low guess never accidentally exceeds the high guess.
- **`ml/metrics.py` 🟢:** Calculates error marks like **sMAPE** (percentage mistake), **MAE** (rupee mistake), and interval coverage (did the actual number land inside the band?).
- **`ml/train.py` 🟡:** The training loop. Shows the model data, adjusts weights, reduces learning rate if stuck, and saves snapshots of the forecast after every epoch for the X-Ray replay.
- **`ml/backtest.py` 🟡:** The referee. Performs walk-forward rolling backtests over multiple time folds to see which model actually wins.
- **`ml/explain.py` 🟢:** Shuffles inputs to calculate feature importance, runs **STL decomposition** (separating smooth trend from calendar waves), and drafts the plain-English briefing text.
- **`ml/xray.py` 🟡:** The medical scanner. Uses PyTorch hooks to capture internal memory gates, convolution layers, and attention heatmaps from the trained model.
- **`ml/glossary.json` 🟢 SAFE TO EDIT:** The dictionary file holding both "Simple" and "Engineer" definitions for every term in the application.
- **`ml/data/synthetic.py` 🟢:** Mathematical recipe that generates realistic artificial business series with holiday spikes and marketing promotions.
- **`ml/models/baselines.py` 🟢:** The classical baseline models: Seasonal-Naive and Holt-Winters ETS.
- **`ml/models/lstm.py` 🟡:** 2-layer Long Short-Term Memory recurrent neural network.
- **`ml/models/gru.py` 🟡:** 2-layer Gated Recurrent Unit network.
- **`ml/models/cnn.py` 🟡:** 1D Temporal Convolutional Network with dilations 1, 2, and 4.
- **`ml/models/transformer.py` 🟡:** PatchTST-lite Transformer with 4 attention heads and patch embeddings.
- **`backend/artifacts/*.pt` 🔴 DON'T TOUCH:** Saved model weight files produced by pretraining.

---

## 7. Backend Tests (`backend/tests/`)

```
backend/tests/
├── test_ml_core.py          🟢 SAFE TO EDIT
├── test_xray.py             🟢 SAFE TO EDIT
└── test_api_integration.py  🟢 SAFE TO EDIT
```

- **`test_ml_core.py` 🟢:** Verifies that RevIN recovers original numbers, Pinball Loss calculates correctly, and models output the right tensor shape.
- **`test_xray.py` 🟢:** Confirms that unrolled LSTM gates match PyTorch output, Transformer attention rows sum to 1.0, the X-Ray payload is under 300 KB, and the glossary has all terms.
- **`test_api_integration.py` 🟢:** Tests user registration, demo loading, and forecast generation end-to-end through the API.

---

## 8. Frontend User Interface (`frontend/`)

```
frontend/
├── package.json             🟡 EDIT WITH CARE
├── tailwind.config.js       🟢 SAFE TO EDIT
├── vite.config.ts           🟢 SAFE TO EDIT
├── index.html               🟢 SAFE TO EDIT
├── public/
│   └── demo-xray.json       🔴 DON'T TOUCH (Generated by run_benchmarks)
└── src/
    ├── main.tsx             🟡 EDIT WITH CARE
    ├── App.tsx              🟢 SAFE TO EDIT
    ├── api/
    │   └── client.ts        🟡 EDIT WITH CARE
    ├── styles/
    │   ├── tokens.css       🟢 SAFE TO EDIT (Colors & Visual Rules)
    │   └── index.css        🟢 SAFE TO EDIT (Fonts & Tailwind)
    ├── components/ui/
    │   ├── Figure.tsx       🟢 SAFE TO EDIT
    │   ├── Stat.tsx         🟢 SAFE TO EDIT
    │   ├── Ledger.tsx       🟢 SAFE TO EDIT
    │   └── TickerStrip.tsx  🟢 SAFE TO EDIT
    ├── features/xray/
    │   ├── XRayToggle.tsx   🟢 SAFE TO EDIT
    │   ├── XRayPanel.tsx    🟢 SAFE TO EDIT
    │   └── stations/        🟢 SAFE TO EDIT (Stations S1 to S7)
    └── pages/
        ├── Landing.tsx      🟢 SAFE TO EDIT
        ├── Auth.tsx         🟢 SAFE TO EDIT
        ├── Datasets.tsx     🟢 SAFE TO EDIT
        ├── UploadWizard.tsx 🟢 SAFE TO EDIT
        ├── ForecastWorkspace.tsx 🟢 SAFE TO EDIT
        ├── Scenario.tsx     🟢 SAFE TO EDIT
        └── DesignSystem.tsx 🟢 SAFE TO EDIT
```

- **`src/styles/tokens.css` 🟢 SAFE TO EDIT:** The home of all visual design choices! Here you can change the warm paper background (`#F4EFE6`), dark mode ink, and the orange signal accent (`#E4491C`).
- **`src/components/ui/` 🟢:** Reusable building blocks: `Figure` (chart wrapper with accessible data table switch), `Stat` (big serif numbers with percentage changes), `Ledger` (rule-based table), and `TickerStrip` (the continuous marquee).
- **`src/features/xray/` 🟢:** The complete Model X-Ray visualizer, including the 7 individual station files (`S1Window.tsx` to `S7Transfer.tsx`).
- **`src/pages/Landing.tsx` 🟢:** The homepage with smooth scroll, live forecast line animation, case studies, and honest guarantee.
- **`src/pages/ForecastWorkspace.tsx` 🟢:** The main dashboard housing all 12 visual figures, KPI cards, and the slide-over X-Ray toggle.
- **`src/pages/Scenario.tsx` 🟢:** The what-if simulator with sliders for marketing campaigns and pricing changes.
- **`src/pages/DesignSystem.tsx` 🟢:** Accessible at `/design` in your browser; shows all UI components in light and dark mode.
