# RevCast Architectural Decisions

This document records architectural, machine learning, and UX design decisions made during the development of RevCast.

## Decision 1: Financial Editorial Visual Language & Tokens
- **Context:** Standard AI SaaS products look identical with generic dark purple gradients, glassmorphism, and robot emojis.
- **Decision:** As specified in the UI/Motion addendum, we adhere strictly to "Financial Editorial" design:
  - Warm paper (`#F4EFE6` / `#0F1412`), deep ink (`#16130F` / `#ECE7DC`), hairline rules (`1px`), and a single accent signal orange (`#E4491C` / `#FF6A3D`).
  - Typography: Serif display (Fraunces), clean humanist body (Hanken Grotesk), tabular numerals and axes in JetBrains Mono.
  - Zero glassmorphism, zero purple gradients, zero sparkles.

## Decision 2: Direct Multi-Horizon Deep Forecasting vs Recursive
- **Context:** Monthly revenue forecasting for $H=1..12$ months can be framed recursively (predict step $t+1$, feed back) or direct multi-horizon (predict all $H$ steps at once).
- **Decision:** Direct multi-horizon linear head `Linear(..., H * 3)` outputting quantiles $[P10, P50, P90]$ simultaneously.
  - Rationale: Avoids error accumulation over the 12-month horizon, enables easy batch training and vectorised inference, and works cleanly with PyTorch autograd.

## Decision 3: Reversible Instance Normalization (RevIN)
- **Context:** User revenue series vary drastically in scale (e.g. ₹30,000 tuition vs ₹8,000,000 cafe chain).
- **Decision:** Normalize each input window $x$ with its mean $\mu$ and standard deviation $\sigma$, perform deep feature transformations in standard normal scale, and project the quantile output back via $\hat{y} = \hat{y}_{norm} \cdot \sigma + \mu$.

## Decision 4: In-Process Thread Worker for Forecast Jobs
- **Context:** Spec requires no Celery or external broker dependency for simple single-node deployment.
- **Decision:** Use Python `concurrent.futures.ThreadPoolExecutor` managed within FastAPI application state, recording job progress $(0-100\%)$ and status (`queued`, `running`, `done`, `failed`) into SQLite/Postgres.

## Decision 5: Real-Model X-Ray via PyTorch Forward Hooks and Manual Cell Trace
- **Context:** The Model X-Ray must show actual internal gate activations (LSTM/GRU), convolutional receptive fields/feature maps (TCN), and multi-head attention weights (PatchTST-lite) from the trained user model without slowing inference.
- **Decision:** Compute and serialize activations in `xray.py` using registered hooks during the final inference step on the latest historical window. For LSTM/GRU, unroll the cell step-by-step using the trained weight matrices to extract forget/input/output/reset gate values with numerical validation ($\le 1e-5$ diff).
