import numpy as np

def calculate_smape(actual: np.ndarray, predicted: np.ndarray) -> float:
    """
    Symmetric Mean Absolute Percentage Error (sMAPE) in percentage [0, 200].
    """
    actual = np.asarray(actual, dtype=float).ravel()
    predicted = np.asarray(predicted, dtype=float).ravel()
    denominator = (np.abs(actual) + np.abs(predicted)) / 2.0
    denominator = np.where(denominator == 0, 1e-8, denominator)
    return float(np.mean(np.abs(predicted - actual) / denominator) * 100.0)

def calculate_mae(actual: np.ndarray, predicted: np.ndarray) -> float:
    actual = np.asarray(actual, dtype=float).ravel()
    predicted = np.asarray(predicted, dtype=float).ravel()
    return float(np.mean(np.abs(predicted - actual)))

def calculate_rmse(actual: np.ndarray, predicted: np.ndarray) -> float:
    actual = np.asarray(actual, dtype=float).ravel()
    predicted = np.asarray(predicted, dtype=float).ravel()
    return float(np.sqrt(np.mean((predicted - actual) ** 2)))

def calculate_mase(train_history: np.ndarray, actual: np.ndarray, predicted: np.ndarray, m: int = 12) -> float:
    """
    Mean Absolute Scaled Error (MASE) using seasonal naive baseline (m=12) scale.
    """
    train_history = np.asarray(train_history, dtype=float).ravel()
    actual = np.asarray(actual, dtype=float).ravel()
    predicted = np.asarray(predicted, dtype=float).ravel()
    
    if len(train_history) <= m:
        # Fallback to non-seasonal lag 1 if history < 12
        scale = np.mean(np.abs(train_history[1:] - train_history[:-1])) if len(train_history) > 1 else 1.0
    else:
        scale = np.mean(np.abs(train_history[m:] - train_history[:-m]))
        
    if scale == 0:
        scale = 1e-8
        
    mae = calculate_mae(actual, predicted)
    return float(mae / scale)

def calculate_coverage(actual: np.ndarray, p10: np.ndarray, p90: np.ndarray) -> float:
    """
    Interval coverage: percentage of ground truth observations falling within [P10, P90].
    Target is approximately 80% (0.80).
    """
    actual = np.asarray(actual, dtype=float).ravel()
    p10 = np.asarray(p10, dtype=float).ravel()
    p90 = np.asarray(p90, dtype=float).ravel()
    inside = (actual >= p10) & (actual <= p90)
    return float(np.mean(inside) * 100.0)

def calculate_mape(actual: np.ndarray, predicted: np.ndarray) -> float | None:
    actual = np.asarray(actual, dtype=float).ravel()
    predicted = np.asarray(predicted, dtype=float).ravel()
    if np.any(actual == 0):
        return None
    return float(np.mean(np.abs((actual - predicted) / actual)) * 100.0)

def evaluate_forecast(actual: np.ndarray, p10: np.ndarray, p50: np.ndarray, p90: np.ndarray, train_history: np.ndarray = None) -> dict:
    smape = calculate_smape(actual, p50)
    mae = calculate_mae(actual, p50)
    rmse = calculate_rmse(actual, p50)
    cov = calculate_coverage(actual, p10, p90)
    mase = calculate_mase(train_history if train_history is not None else actual, actual, p50)
    mape = calculate_mape(actual, p50)
    
    return {
        "smape": round(smape, 2),
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "mase": round(mase, 3),
        "coverage": round(cov, 1),
        "mape": round(mape, 2) if mape is not None else None
    }
