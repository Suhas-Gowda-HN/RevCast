import numpy as np
from statsmodels.tsa.holtwinters import ExponentialSmoothing

class SeasonalNaiveModel:
    """
    Seasonal-Naive Baseline:
    Predicts the future month h by repeating the value from 12 months prior:
      y_{t+h} = y_{t+h-12}
    Empirical quantiles P10, P90 are estimated from historical seasonal residual variance.
    """
    def __init__(self, m: int = 12):
        self.m = m
        self.history = None
        self.std_resid = 0.0

    def fit(self, history: np.ndarray):
        self.history = np.asarray(history, dtype=float).ravel()
        if len(self.history) > self.m:
            residuals = self.history[self.m:] - self.history[:-self.m]
            self.std_resid = float(np.std(residuals)) if len(residuals) > 0 else 0.0
        else:
            self.std_resid = float(np.std(self.history)) * 0.1 if len(self.history) > 1 else 100.0
        return self

    def predict(self, horizon: int = 12) -> np.ndarray:
        """
        Returns predictions shape [H, 3] = (P10, P50, P90).
        """
        p50 = []
        n = len(self.history)
        for h in range(1, horizon + 1):
            idx = n - self.m + ((h - 1) % self.m)
            val = self.history[idx] if idx >= 0 else self.history[-1]
            p50.append(val)
            
        p50 = np.array(p50)
        # 80% confidence interval: z ≈ 1.28
        p10 = np.maximum(0.0, p50 - 1.28 * self.std_resid)
        p90 = p50 + 1.28 * self.std_resid
        return np.stack([p10, p50, p90], axis=-1)

class ETSModelWrapper:
    """
    Exponential Smoothing (ETS) Baseline:
    Uses statsmodels ExponentialSmoothing with automatic trend/seasonality selection.
    Quantiles estimated from residual standard error.
    """
    def __init__(self, m: int = 12):
        self.m = m
        self.model_fit = None
        self.history = None
        self.std_resid = 0.0

    def fit(self, history: np.ndarray):
        self.history = np.asarray(history, dtype=float).ravel()
        # Fall back to additive if history is short (< 24 months)
        seasonal = "add" if len(self.history) >= 2 * self.m else None
        seasonal_periods = self.m if seasonal is not None else None
        
        try:
            model = ExponentialSmoothing(
                self.history,
                trend="add",
                seasonal=seasonal,
                seasonal_periods=seasonal_periods,
                initialization_method="estimated"
            )
            self.model_fit = model.fit(optimized=True)
            residuals = self.model_fit.resid
            self.std_resid = float(np.std(residuals))
        except Exception:
            # Fallback simple exponential smoothing
            try:
                model = ExponentialSmoothing(self.history, trend=None, seasonal=None)
                self.model_fit = model.fit()
                self.std_resid = float(np.std(self.model_fit.resid))
            except Exception:
                self.model_fit = None
                self.std_resid = float(np.std(self.history)) * 0.1
        return self

    def predict(self, horizon: int = 12) -> np.ndarray:
        """
        Returns predictions shape [H, 3] = (P10, P50, P90).
        """
        if self.model_fit is not None:
            try:
                forecast = self.model_fit.forecast(horizon)
                p50 = np.asarray(forecast, dtype=float)
            except Exception:
                p50 = np.repeat(self.history[-1], horizon)
        else:
            p50 = np.repeat(self.history[-1], horizon)
            
        p10 = np.maximum(0.0, p50 - 1.28 * self.std_resid)
        p90 = p50 + 1.28 * self.std_resid
        return np.stack([p10, p50, p90], axis=-1)
