# 04 — The Model X-Ray Explained

The **Model X-Ray** is RevCast's signature feature. Instead of treating artificial intelligence like a magic black box, the X-Ray opens an interactive inspection panel showing the exact math and internal memory valves that produced the user's forecast.

---

## 1. How the X-Ray Works (Under the Hood)

When a forecast completes, the backend runs the trained neural network through a special scanner in `backend/app/ml/xray.py`.

Using PyTorch **forward hooks** (listening wires attached to neural network layers), RevCast extracts the internal numbers from the final historical window. It rounds them to 4 decimals and compresses the entire payload to well under 300 KB so your browser loads it instantly.

Every visual in the X-Ray has a truth badge at the top:
- **`Real values from your model`** (Green checkmark): These numbers were computed directly by the trained network on the user's data.
- **`Illustration`** (Grey circle): An interactive educational tool demonstrating a formula (like draggable loss penalties) that uses browser-side math for learning.

---

## 2. Walkthrough of the 7 Stations

```
[ STATION 1: Window Framing ] ──► [ STATION 2: RevIN Scaling ] ──► [ STATION 3: Network Gates & Attention ]
                                                                               │
[ STATION 6: Epoch Replay ]   ◄── [ STATION 5: Pinball Loss ]  ◄── [ STATION 4: Quantile Heads (P10, P50, P90) ]
       │
       ▼
[ STATION 7: Transfer Learning & Honest Scoreboard ]
```

### Station 01 — Your Data Becomes a Window
- **What it shows:** 12 bars representing the lookback window of the user's most recent 12 months of sales.
- **Where data comes from:** `xray_json -> station_1` generated in `backend/app/ml/xray.py`.
- **Badge:** `Real values from your model`.
- **What it means in plain words:** Explains that the model does not guess randomly. It looks through a 12-month magnifying glass at your past to find patterns for the next 12 months.
- **Hover interaction:** Hovering over any month bar highlights that month and shows its exact rupee value.

### Station 02 — Make it Fair (RevIN + Calendar Signals)
- **What it shows:**
  1. A before/after transformation: raw sales (e.g. ₹5,40,000) converted into standardized deviations around zero (e.g. $+1.2\sigma$, $-0.8\sigma$) alongside the window mean ($\mu$) and standard deviation ($\sigma$).
  2. A circular 2D clock showing how calendar months are turned into smooth continuous sine and cosine waves.
- **Where data comes from:** `xray_json -> station_2` calculated via `RevIN` in `backend/app/ml/revin.py`.
- **Badge:** `Real values from your model`.
- **What it means in plain words:** Shows why the same model can forecast a small tutor earning ₹30,000 and a large company earning ₹50,00,000 without getting confused by the number of zeros.

### Station 03 — Inside the Network (Architecture Internals)
- **What it shows:** Switchable based on the trained model architecture:
  - **LSTM / GRU:** A timeline table of all 12 steps showing the actual numerical gate values between 0.0 (valve closed) and 1.0 (valve open) for the Forget Gate, Input Gate, and Output Gate, plus the hidden state energy norm.
  - **Transformer (PatchTST):** An interactive $10 \times 10$ attention heatmap with a head selector (Heads 1 to 4) showing which past 3-month patches the model attended to.
  - **1D-CNN:** Three stacked horizontal bars showing how dilated convolution layers expand their receptive field from 3 months to 7 months, and finally to 15 months.
- **Where data comes from:** `xray_json -> station_3` extracted via forward hooks in `backend/app/ml/xray.py`.
- **Badge:** `Real values from your model`.
- **What it means in plain words:** Shows the actual internal memory state of the computer brain right before it made the forecast.

### Station 04 — Three Answers at Once (Quantile Heads)
- **What it shows:** A visual timeline for the upcoming 6 to 12 months displaying three bars per month: the conservative floor (**P10**), expected median (**P50**), and optimistic ceiling (**P90**), alongside the measured backtest coverage percentage.
- **Where data comes from:** `forecast_json` and `backtest_json`.
- **Badge:** `Real values from your model`.
- **What it means in plain words:** Proves that the model provides an honest 80% safety range so a business owner knows their worst-case and best-case cash flow, not just a single guess.

### Station 05 — How it Learns (Pinball Loss & Convergence)
- **What it shows:** A side-by-side view:
  1. An interactive pinball loss calculator with two sliders (Actual Revenue $y$ vs Model Guess $\hat{y}$) and buttons for $\tau \in \{0.1, 0.5, 0.9\}$ demonstrating how under-guessing is penalized differently from over-guessing.
  2. The real training loss curve vs out-of-sample validation loss curve across all epochs, with the early-stopping best epoch highlighted in orange.
- **Where data comes from:**
  - Interactive simulator: Calculated live in the browser using the mathematical formula from `losses.py`.
  - Loss curve: Real training history from `training_trace_json`.
- **Badges:** `Formula: Illustration` + `Loss Curve: Real`.
- **What it means in plain words:** Shows how the model was trained and proves that training stopped before the model began overfitting.

### Station 06 — Training Replay (Epoch Scrubber)
- **What it shows:** A timeline scrubber with a Play/Pause button. As you drag the slider from Epoch 1 to the final epoch, a small chart dynamically morphs, showing how the forecast evolved from a flat rough guess into its finished seasonal shape while the loss numbers tick down.
- **Where data comes from:** `training_trace_json -> snapshots` recorded at the end of each epoch in `backend/app/ml/train.py`.
- **Badge:** `Real values from your model`.
- **What it means in plain words:** Like a time-lapse video of a house being built, this shows the model actually learning the seasonal rhythm step by step.

### Station 07 — Borrowed Experience & Honest Scoreboard
- **What it shows:**
  1. A two-phase transfer learning comparison: the backtest error before fine-tuning (zero-shot) vs the final error after fine-tuning (e.g. $14.8\%$ dropping to $8.9\%$, a $39.8\%$ improvement).
  2. The complete leaderboard ranking all models including classical baselines, with an honest verdict explaining whether a simple baseline or a deep network won.
- **Where data comes from:** `transfer_json` and `leaderboard_json`.
- **Badge:** `Real values from your model`.
- **What it means in plain words:** Proves that pretraining gave the model a head start, while keeping the system honest about whether classical math beat the AI.

---

## 3. Which Files Build the X-Ray (Frontend & Backend)

If you want to view, style, or change any station, here are the exact files:

```
frontend/src/features/xray/
├── XRayToggle.tsx            # The On/Off button that opens the slide-over
├── XRayPanel.tsx             # The main container holding the stepper and Simple/Engineer switch
└── stations/
    ├── S1Window.tsx          # Station 1 (Lookback window)
    ├── S2Normalise.tsx       # Station 2 (RevIN and Calendar Clock)
    ├── S3Internals.tsx       # Station 3 (LSTM gates, CNN convs, Attention heatmap)
    ├── S4Quantiles.tsx       # Station 4 (P10, P50, P90 bars)
    ├── S5Loss.tsx            # Station 5 (Interactive Pinball simulator + Real loss curve)
    ├── S6Replay.tsx          # Station 6 (Epoch timeline scrubber)
    └── S7Transfer.tsx        # Station 7 (Transfer learning and honest leaderboard)
```

- **Backend Collector:** `backend/app/ml/xray.py` (collects activations from PyTorch layers).
- **Teaser Demo File:** `frontend/public/demo-xray.json` (pre-computed real payload so the homepage teaser loads instantly without waiting for a server job).
