# 03 — The Models Explained

This document explains every single forecasting model in RevCast, how the data is prepared, how to read the scoreboard, and what the real numbers from our benchmarks actually prove.

---

## 1. The Six Models in the Race

RevCast trains up to 6 different models for every dataset. Think of them like 6 runners in a track race, each with a different running style:

| Model Name | Type | File Location | Real-Life Analogy |
|---|---|---|---|
| **Seasonal-Naive** | Baseline | `backend/app/ml/models/baselines.py` | Repeating whatever happened exactly 12 months ago on the calendar. |
| **ETS (Holt-Winters)** | Baseline | `backend/app/ml/models/baselines.py` | A smooth rolling average that follows current momentum plus repeating yearly waves. |
| **LSTM** | Deep Learning | `backend/app/ml/models/lstm.py` | A notebook with gates: writes important memories down, forgets clutter, passes ideas forward. |
| **GRU** | Deep Learning | `backend/app/ml/models/gru.py` | A streamlined version of the LSTM with fewer buttons, faster to train. |
| **1D-CNN (TCN)** | Deep Learning | `backend/app/ml/models/cnn.py` | Looking at the timeline through three magnifying glasses of different widths (3, 7, 15 months). |
| **Transformer (PatchTST)** | Deep Learning | `backend/app/ml/models/transformer.py` | A spotlight that looks at groups of months (patches) and measures which past months matter most. |

---

## 2. Model by Model: How They Work and Their Settings

### 1. Seasonal-Naive (The Calendar Copycat)
- **What it does:** If you want to know sales for next October, it simply takes your sales from last October.
- **Why it matters:** It requires zero training time and takes 0.001 seconds to run. If an advanced neural network cannot beat this copycat, the neural network is useless for that series.
- **Settings:** None. Fixed seasonal period $m=12$.

### 2. ETS / Exponential Smoothing (The Momentum Balancer)
- **What it does:** Uses classical statistics (**statsmodels**) to balance long-term growth trends with repeating annual seasonal waves.
- **Strengths:** Outstanding on shorter histories (under 36 months) where deep neural networks do not have enough samples to learn.
- **Settings:** Automatically tests additive vs multiplicative seasonal components and picks the best one by mathematical likelihood (**AIC**).

### 3. LSTM (Long Short-Term Memory)
- **What it does:** A recurrent neural network that processes your history one month at a time ($t=1$ to $t=12$). At each step, special internal valves (**gates**) decide what percentage of past history to keep, what to throw away, and what to output.
- **Key Settings (`hyperparameters`):**
  - `hidden_dim = 64` (Memory size): How many numbers it uses to remember the past. *Raise it:* Can memorize more complex patterns, but might overfit on small data. *Lower it (e.g. 32):* Learns faster, safer against memorizing flukes.
  - `num_layers = 2`: How many memory layers are stacked on top of each other.
  - `dropout = 0.2`: Randomly turns off 20% of internal connections during training so the network does not rely on any single crutch.

### 4. GRU (Gated Recurrent Unit)
- **What it does:** Similar to LSTM, but combines the memory and hidden state into a single stream using just two valves: a Reset Gate and an Update Gate.
- **Key Settings:** Same as LSTM (`hidden_dim = 64`, `dropout = 0.2`). Often runs about 20% faster than LSTM.

### 5. 1D-CNN (Temporal Convolutional Network)
- **What it does:** Slides mathematical filters across past months. Uses **dilated convolutions** (skipping steps with gaps of 1, 2, and 4 months) to expand its field of view from 3 months up to 15 months without letting future information leak backwards into the past.
- **Key Settings:**
  - `num_channels = 32`: Number of pattern-detecting filters in each layer.
  - `kernel_size = 3`: Each filter examines 3 consecutive months at a time.
- **Real-World Finding:** As shown in `results/benchmarks.md`, on very small monthly series (36 to 48 numbers), dilated convolutions can produce erratic forecasts if weights swing. It performed poorly in our benchmark runs.

### 6. Transformer (PatchTST-Lite)
- **What it does:** The same architecture family behind modern large language models, but tailored for monthly money numbers. Instead of looking at single points, it slices history into overlapping 3-month **patches** (like `[Jan, Feb, Mar]`, `[Feb, Mar, Apr]`). It then uses **multi-head self-attention** to measure how much past seasons should influence each future month.
- **Key Settings:**
  - `d_model = 64`: The embedding width for each patch.
  - `nhead = 4`: 4 independent attention heads searching for different seasonal relationships at the same time.
  - `dim_feedforward = 128`: The internal thinking layer size inside each attention block.

---

## 3. Data Preparation Steps (How Numbers Become Tensors)

Before any neural network can read your sales, three preparation steps happen in `backend/app/ml/`:

1. **Sliding Look-back Windowing (`data/loaders.py`):**
   A window of length $L=12$ months moves across your past history step by step. If you have 36 months, the first window is months 1–12 (predicting 13–24), the next is months 2–13, and so on. This turns a short history into multiple training examples.
2. **RevIN Normalization (`revin.py`):**
   **RevIN** calculates the mean average and standard deviation for each 12-month window. It turns raw rupee numbers like ₹5,40,000 into standard numbers around zero (like $+1.2$ or $-0.8$). The network works entirely in this fair scale. After predicting, RevIN multiplies the answers back into actual rupees.
3. **Harmonic Calendar Month Signals (`data/loaders.py`):**
   Humans know that December (month 12) is right next to January (month 1). But a computer sees 12 and 1 as far apart. RevCast converts months into smooth circular waves using $\sin(2\pi \cdot \text{month}/12)$ and $\cos(2\pi \cdot \text{month}/12)$.

---

## 4. The Training Recipe & Pinball Loss

- **Direct Multi-Horizon Head:** All deep models output all 12 future months in a single forward pass through a linear layer of size `[batch, 12, 3]`.
- **Pinball Loss (`losses.py`):** Most basic math models only try to predict the average. RevCast uses **Pinball Loss** (an asymmetric penalty rule) to train three distinct percentiles at once:
  - $\tau = 0.10$ produces **P10** (conservative floor: only 10% chance sales fall below this).
  - $\tau = 0.50$ produces **P50** (expected median forecast).
  - $\tau = 0.90$ produces **P90** (optimistic ceiling: only 10% chance sales rise above this).
- **Optimizer & Early Stopping (`train.py`):**
  Uses **AdamW** with a learning rate of $1\times 10^{-4}$ for fine-tuning. If out-of-sample validation loss does not improve for 4 or 5 epochs, training stops immediately (**early stopping**) to prevent **overfitting** (memorizing random past noise).

---

## 5. How to Read the Leaderboard & Error Scores

In `results/benchmarks.md`, models are graded using a rolling-origin walk-forward **backtest**:

| Metric | What It Means in Plain English | Good Score Range |
|---|---|---|
| **sMAPE** (Symmetric Mean Absolute Percentage Error) | The average percentage difference between the model's guess and what really happened. | **Under 10% is excellent.** 10%–15% is good for monthly business sales. Above 25% means the model struggled. |
| **MAE** (Mean Absolute Error) | The average rupee mistake in actual currency. | Lower is better (e.g. ₹5,967 off on a ₹45,000 tuition series). |
| **RMSE** (Root Mean Squared Error) | Like MAE, but penalizes large one-off blunders much more heavily. | Close to MAE indicates steady, consistent predictions without giant misses. |
| **Coverage (P10–P90)** | The percentage of actual historical months that landed safely inside the shaded forecast band. | **Target is ~80%.** If coverage is 80%, your safety range was perfectly calibrated. |

---

## 6. Real Strengths & Weaknesses (Observed in `results/benchmarks.md`)

These are not theoretical textbook claims; these are the actual results from our benchmark runs:

1. **Tutor Dataset (36 Months, ₹32k/mo):**
   - **Winner: ETS Baseline (sMAPE 11.46%)**
   - *Why:* 36 months gave only 12 training windows. The classical Holt-Winters formula captured the momentum cleanly without needing thousands of weights. Transformer was second at 14.40%.
2. **Cafe Bella Vista (48 Months, ₹5.4 Lakh/mo):**
   - **Winner: Transformer (sMAPE 8.95%)**
   - *Why:* The cafe had strong summer dips and festive Diwali surges. The PatchTST attention heads learned these multi-month relationships, beating ETS (10.56%) and Seasonal-Naive (10.68%).
3. **Enterprise Dataset (84 Months, Multi-Series):**
   - **Winner: ETS Baseline (sMAPE 4.35%)**
   - *Why:* On steady, smooth multi-year enterprise contracts, simple statistical exponential smoothing achieved a phenomenal 4.35% error rate, slightly edging out Transformer (5.45%).
4. **The CNN Weakness:**
   - On small monthly sequences, the 1D-CNN dilated blocks had severe generalization instability (108% to 199% error). It is kept in the codebase for student comparison, but the leaderboard rightly ranks it last.
