# 07 — How to Change Things (The Cookbook)

This document is your step-by-step recipe book. Each recipe gives you the exact file to open, what lines to change, how to test your change, and what common mistakes to avoid.

---

## Recipe 1: Change Colors or Fonts

- **File to Edit:** `frontend/src/styles/tokens.css`
- **What to do:**
  1. To change the orange accent color, update `--signal`:
     ```css
     --signal: #E4491C; /* Replace with your color, e.g. #2563EB for electric blue */
     ```
  2. To change the page background, update `--paper`:
     ```css
     --paper: #F4EFE6; /* Replace with #FFFFFF for crisp modern white */
     ```
  3. To change fonts, open `frontend/src/styles/index.css` and `frontend/tailwind.config.js`. Replace the font import with another `@fontsource` font.
- **How to test:**
  ```bash
  cd frontend && npm run build
  ```
- **What can go wrong:** Make sure you update both light mode (top) and dark mode (`.dark`) blocks, or dark mode will keep the old accent.

---

## Recipe 2: Change the Landing Page Text & Headlines

- **File to Edit:** `frontend/src/pages/Landing.tsx`
- **What to do:**
  Search for the headline text inside the file:
  ```tsx
  Know next month’s revenue before it arrives.
  ```
  Replace it with your desired company pitch or slogan.
- **How to test:** Refresh your browser at `http://localhost:5173`.
- **What can go wrong:** Keep JSX tags balanced. If you use quotes inside your text, use `&quot;` or curly apostrophes (`’`).

---

## Recipe 3: Change the Logo or Project Name

- **Files to Edit:**
  1. `frontend/index.html` (Change `<title>RevCast</title>`).
  2. `frontend/src/pages/Landing.tsx` (Change `<Link to="/">RevCast</Link>`).
  3. `frontend/src/pages/ForecastWorkspace.tsx` (Top bar wordmark).
  4. `backend/app/core/config.py` (Change `PROJECT_NAME = "RevCast"`).
- **How to test:**
  ```bash
  cd frontend && npm run build
  ```
- **What can go wrong:** Check that the API title matches if you look at the `/docs` Swagger page.

---

## Recipe 4: Add a New Chart to the Workspace Dashboard

- **Files to Edit:**
  1. Open `frontend/src/pages/ForecastWorkspace.tsx`.
  2. Choose where you want the new chart in the grid.
  3. Wrap your chart inside the reusable `<Figure>` primitive:
     ```tsx
     <Figure
       number="11"
       title="Quarterly Cumulative Revenue"
       caption="Aggregated revenue across rolling 3-month windows."
     >
       <div className="h-48 w-full">
         {/* Insert any Recharts or SVG component here */}
       </div>
     </Figure>
     ```
- **How to test:** Open `http://localhost:5173/workspace` to verify responsive layout at 360px and 1280px widths.
- **What can go wrong:** Always give the `<ResponsiveContainer>` a fixed-height parent wrapper (e.g. `className="h-48 w-full"`), otherwise Recharts will collapse to 0 height.

---

## Recipe 5: Add a New Column or Feature to the CSV

- **Files to Edit:**
  1. `backend/app/services/cleaning.py` (Inside `detect_columns` and `inspect_and_clean_data`).
  2. Any column that is not Date, Revenue, or Series ID is automatically treated as an exogenous **driver** (e.g. `footfall`, `ad_spend`, `promo`).
  3. To add a custom scaling rule for the new driver, update `backend/app/ml/data/loaders.py` inside `create_windows`.
- **How to test:**
  ```bash
  PYTHONPATH=backend .venv/bin/pytest backend/tests/test_ml_core.py
  ```
- **What can go wrong:** Driver columns must be numeric. Text or category columns (like "sunny/rainy") must be converted into 0 and 1 numbers first.

---

## Recipe 6: Change the Forecast Horizon Limit (e.g. from 12 to 24 Months)

- **Files to Edit:**
  1. `backend/app/core/models.py`: Update `ForecastJob.horizon` default if needed.
  2. `backend/app/schemas/forecast.py`: Update `ForecastJobCreate.horizon: int = 12`.
  3. `frontend/src/pages/UploadWizard.tsx`: Update any horizon selection input.
- **How to test:** Run a test forecast job and check that predictions array length equals your new horizon.
- **What can go wrong:** Predicting 24 months into the future on a series that is only 24 months long is statistically risky. The model will extrapolate far beyond its training window.

---

## Recipe 7: Add a New Built-In Demo Dataset

- **Files to Edit:**
  1. Put your new CSV file into `data/demo/my_dataset.csv`.
  2. Open `backend/app/api/demo.py` and add an entry to `DEMO_CONFIGS`:
     ```python
     "retail": {
         "key": "retail",
         "name": "Supermarket Retail",
         "persona": "retail",
         "description": "60 months of grocery store inventory turnover.",
         "filename": "retail.csv",
         "currency": "$"
     }
     ```
- **How to test:** Open the `/datasets` page in your browser. The new card will appear instantly in the Demo Datasets section.
- **What can go wrong:** Ensure the CSV has at least 12 rows, a column with dates, and a column with numbers.

---

## Recipe 8: Change a Model Setting (Hyperparameters)

- **Files to Edit:**
  - For LSTM: `backend/app/ml/models/lstm.py` (e.g. change `hidden_dim = 64` to `32`, or `dropout = 0.2` to `0.1`).
  - For Transformer: `backend/app/ml/models/transformer.py` (e.g. change `nhead = 4` or `d_model = 64`).
- **How to test:**
  ```bash
  PYTHONPATH=backend .venv/bin/pytest backend/tests/test_ml_core.py
  ```
- **What can go wrong:** For the Transformer, `d_model` must be evenly divisible by `nhead` (e.g. 64 is divisible by 4, but 50 is not).

---

## Recipe 9: Retrain the Pretrained Base Models

- **Script to Run:** `backend/app/ml/pretrain.py`
- **What to do:**
  Run the pretraining command in your terminal:
  ```bash
  PYTHONPATH=backend .venv/bin/python -m app.ml.pretrain --series 100 --epochs 15
  ```
  This will generate a fresh synthetic pretraining corpus, train all 4 deep models, and overwrite the `.pt` weight files in `backend/artifacts/`.
- **How to test:**
  ```bash
  ls -lh backend/artifacts/
  ```
- **What can go wrong:** If your laptop gets hot, lower the `--series` count to 30 or `--epochs` to 6.

---

## Recipe 10: Turn the AI Narrative Summary On or Off

- **Files to Edit:** `backend/app/core/config.py` and `backend/app/ml/explain.py`
- **What to do:**
  - By default, RevCast uses a deterministic editorial template and costs ₹0 / $0.
  - To enable Claude or another LLM, export your API key in your terminal or `.env` file:
    ```bash
    export ANTHROPIC_API_KEY="sk-ant-api..."
    ```
  - To permanently disable outside calls, leave `ANTHROPIC_API_KEY=None`. RevCast will automatically fall back to the built-in template.
- **How to test:** Run `test_api_integration.py` to confirm the narrative text is generated.

---

## Recipe 11: Add a New Station to the Model X-Ray

- **Files to Edit:**
  1. Create a new frontend file: `frontend/src/features/xray/stations/S8MyStation.tsx`.
  2. Open `frontend/src/features/xray/XRayPanel.tsx`:
     - Add the new station to the `stations` array (`{ id: 8, name: "08 Custom", label: "My Custom Visual" }`).
     - Render `<S8MyStation />` when `activeStation === 8`.
  3. If your new station needs backend numbers, add a key to `collect_activations` inside `backend/app/ml/xray.py`.
- **How to test:**
  ```bash
  cd frontend && npm run build
  ```
- **What can go wrong:** Always include a `<DataBadge>` on your station so the user knows if the visual represents real model weights or an educational illustration.
