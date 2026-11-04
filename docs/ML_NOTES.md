# RevCast Machine Learning Technical Notes

## 1. Problem Formulation & Windowing
Given a monthly revenue time series $y_{1}, y_{2}, \dots, y_{T}$ and optional exogenous calendar features and business drivers $x_t \in \mathbb{R}^D$:
- **Look-back window**: $L=12$ months (configurable $6 \le L \le 24$).
- **Forecast horizon**: $H=12$ months (configurable $1 \le H \le 12$).
- **Supervised samples**: At each time step $t \in [L, T - H]$, the input tensor is $X \in \mathbb{R}^{L \times (1 + 2 + D)}$ containing:
  1. Historical monthly revenue $y_{t-L:t}$
  2. Harmonic calendar month features: $\sin(2\pi \cdot \text{month}/12)$ and $\cos(2\pi \cdot \text{month}/12)$
  3. Normalized exogenous drivers (promotions, price indexes, ad spend)
- **Target**: Multi-horizon revenue $Y \in \mathbb{R}^{H}$.

## 2. Reversible Instance Normalization (RevIN)
To handle severe non-stationarity and drastic scale differences across businesses (e.g. ₹30,000/mo vs ₹10,000,000/mo) without leaking future statistics:
1. For each window $X_{rev} \in \mathbb{R}^{L}$, calculate mean $\mu = \frac{1}{L} \sum x_i$ and standard deviation $\sigma = \sqrt{\frac{1}{L} \sum (x_i - \mu)^2 + \epsilon}$.
2. Normalize inputs: $\tilde{X}_{rev} = (X_{rev} - \mu) / \sigma$.
3. Deep models compute in normalized zero-mean unit-variance space: $\tilde{\hat{Y}} \in \mathbb{R}^{H \times 3}$.
4. De-normalize outputs back to raw currency: $\hat{Y} = \tilde{\hat{Y}} \cdot \sigma + \mu$.

## 3. Quantile (Pinball) Loss & Monotonicity
Forecasts must provide probabilistic uncertainty intervals $P_{10}$ (pessimistic / 10th percentile), $P_{50}$ (median), and $P_{90}$ (optimistic / 90th percentile).
For quantile $\tau \in \{0.1, 0.5, 0.9\}$ and error $e = y - \hat{y}_\tau$:
$$\mathcal{L}_\tau(y, \hat{y}_\tau) = \max(\tau e, (\tau - 1)e) = \begin{cases} \tau(y - \hat{y}_\tau) & \text{if } y \ge \hat{y}_\tau \\ (1 - \tau)(\hat{y}_\tau - y) & \text{if } y < \hat{y}_\tau \end{cases}$$
The composite loss is:
$$\mathcal{L} = \frac{1}{3 H} \sum_{h=1}^H \sum_{\tau \in \{0.1, 0.5, 0.9\}} \mathcal{L}_\tau(y_h, \hat{y}_{h, \tau})$$
At inference, outputs are sorted along the quantile dimension to guarantee $P_{10} \le P_{50} \le P_{90}$.

## 4. Model Architectures
1. **Seasonal-Naive (Baseline)**: $\hat{y}_{t+h} = y_{t+h-12}$.
2. **ETS / Auto-ARIMA (Baseline)**: Additive/multiplicative Holt-Winters exponential smoothing fitted via statsmodels.
3. **LSTM**: RevIN $\to$ 2-layer LSTM ($d=64$, dropout=0.2) $\to$ final hidden state $h_L \to$ Linear projection to $H \times 3$.
4. **GRU**: RevIN $\to$ 2-layer GRU ($d=64$, dropout=0.2) $\to$ final hidden state $\to$ Linear projection to $H \times 3$.
5. **1D-CNN (TCN-style)**: RevIN $\to$ 3 causal 1D conv blocks with kernel 3, dilations $d \in \{1, 2, 4\}$, ReLU, residual connections $\to$ adaptive average pooling $\to$ Linear projection to $H \times 3$.
6. **Transformer (PatchTST-lite)**: RevIN $\to$ 1D patching (patch size 3, stride 1) $\to$ Linear embedding ($d_{model}=64$) + sinusoidal positional encoding $\to$ 2 Transformer Encoder layers (4 attention heads, FF dimension 128) $\to$ Flatten $\to$ Linear projection to $H \times 3$.

## 5. Model X-Ray Forward-Hook Tracing
To explain the model step-by-step with real numbers:
- **LSTM / GRU**: Unrolled manual pass through the trained recurrent weights extracts the exact Forget Gate $f_t$, Input Gate $i_t$, Candidate Cell $\tilde{C}_t$, and Output Gate $o_t$ for all $t=1..L$.
- **1D-CNN**: PyTorch hooks record layer activations and kernel weights, revealing how the receptive field expands across dilations 1, 2, and 4.
- **Transformer**: Multihead attention hook captures query-key attention matrix $A \in \mathbb{R}^{\text{heads} \times \text{tokens} \times \text{tokens}}$, showing how the forecast attends to specific historical patches.
