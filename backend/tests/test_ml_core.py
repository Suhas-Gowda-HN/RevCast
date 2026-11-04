import pytest
import torch
import numpy as np
import pandas as pd

from app.ml.revin import RevIN
from app.ml.losses import PinballLoss, sort_quantiles
from app.ml.data.loaders import create_windows, extract_calendar_features
from app.ml.models.lstm import LSTMForecaster
from app.ml.models.gru import GRUForecaster
from app.ml.models.cnn import CNNForecaster
from app.ml.models.transformer import TransformerForecaster
from app.ml.metrics import calculate_smape, calculate_mae, calculate_rmse, calculate_coverage

def test_revin_roundtrip():
    """Verify that denorm(norm(x)) ≈ x within numerical precision."""
    revin = RevIN(num_features=1)
    x = torch.tensor([[[25000.0], [32000.0], [28000.0], [45000.0]]], dtype=torch.float32)
    norm_x = revin.norm(x)
    recovered = revin.denorm(norm_x)
    assert torch.allclose(x, recovered, atol=1e-3), "RevIN roundtrip failed"

def test_pinball_loss_hand_computed():
    """Verify pinball loss on known hand calculation."""
    # y_true = 100, y_pred = 80 -> error = +20 (under-prediction)
    # for q = 0.9: loss = 0.9 * 20 = 18.0
    criterion = PinballLoss(quantiles=[0.9])
    y_pred = torch.tensor([[[80.0]]])
    y_true = torch.tensor([[[100.0]]])
    loss = criterion(y_pred, y_true)
    assert abs(loss.item() - 18.0) < 1e-4

    # y_true = 80, y_pred = 100 -> error = -20 (over-prediction)
    # for q = 0.1: loss = (0.1 - 1.0) * (-20) = 0.9 * 20 = 18.0
    criterion_low = PinballLoss(quantiles=[0.1])
    y_pred_over = torch.tensor([[[100.0]]])
    y_true_over = torch.tensor([[[80.0]]])
    loss_low = criterion_low(y_pred_over, y_true_over)
    assert abs(loss_low.item() - 18.0) < 1e-4

def test_monotonicity_guard():
    """Verify sort_quantiles forces P10 <= P50 <= P90."""
    pred = torch.tensor([[[120.0, 95.0, 110.0]]])
    sorted_p = sort_quantiles(pred)
    assert sorted_p[0, 0, 0] <= sorted_p[0, 0, 1] <= sorted_p[0, 0, 2]
    assert torch.equal(sorted_p, torch.tensor([[[95.0, 110.0, 120.0]]]))

def test_windowing_shapes_and_no_leakage():
    """Verify sliding windows do not leak future information."""
    dates = pd.date_range("2020-01-01", periods=36, freq="MS")
    date_strs = pd.Series([d.strftime("%Y-%m-%d") for d in dates])
    revenue = np.arange(100, 136, dtype=float)
    
    x_w, y_w = create_windows(revenue, date_strs, lookback=12, horizon=12, stride=1)
    assert x_w.shape[1] == 12, "Lookback window length should be 12"
    assert x_w.shape[2] == 3, "Channel dimension should be 3 (rev, sin, cos)"
    assert y_w.shape[1] == 12, "Horizon length should be 12"
    
    # Target of first window must strictly start at index 12 (month 13)
    assert y_w[0, 0] == revenue[12]
    assert x_w[0, -1, 0] == revenue[11]

def test_deep_models_forward_and_shapes():
    """Verify all 4 deep models output [batch, H, 3]."""
    x = torch.randn(2, 12, 3) * 50000 + 100000
    
    models = [
        LSTMForecaster(in_channels=3, horizon=12),
        GRUForecaster(in_channels=3, horizon=12),
        CNNForecaster(in_channels=3, horizon=12),
        TransformerForecaster(in_channels=3, horizon=12)
    ]
    
    for m in models:
        m.eval()
        with torch.no_grad():
            out = m(x)
            assert out.shape == (2, 12, 3), f"{m.__class__.__name__} output shape incorrect: {out.shape}"
            # Verify quantiles are sorted
            assert torch.all(out[:, :, 0] <= out[:, :, 1])
            assert torch.all(out[:, :, 1] <= out[:, :, 2])

def test_metrics_calculations():
    actual = np.array([100.0, 200.0, 300.0])
    pred = np.array([110.0, 190.0, 310.0])
    p10 = np.array([90.0, 170.0, 280.0])
    p90 = np.array([120.0, 220.0, 330.0])
    
    smape = calculate_smape(actual, pred)
    mae = calculate_mae(actual, pred)
    rmse = calculate_rmse(actual, pred)
    cov = calculate_coverage(actual, p10, p90)
    
    assert smape > 0 and smape < 10.0
    assert mae == 10.0
    assert abs(rmse - 10.0) < 1e-5
    assert cov == 100.0
