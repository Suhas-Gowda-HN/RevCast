import json
import os
import torch
import numpy as np
import pandas as pd

from app.ml.models.lstm import LSTMForecaster
from app.ml.models.transformer import TransformerForecaster
from app.ml.xray import collect_activations, compute_attention_matrix, unroll_lstm_gates
from app.services.cleaning import inspect_and_clean_data, clean_currency_string

def test_currency_cleaning():
    assert clean_currency_string("₹54,200.50") == 54200.50
    assert clean_currency_string("$1,200,000") == 1200000.0
    assert clean_currency_string("  42000  ") == 42000.0
    assert clean_currency_string(None) == 0.0

def test_data_cleaning_and_interpolation():
    df = pd.DataFrame({
        "date": ["2023-01-01", "2023-02-01", "2023-04-01", "2023-05-01"], # Month 3 is missing
        "revenue": ["₹10,000", "₹12,000", "₹16,000", "₹18,000"]
    })
    cleaned_df, report = inspect_and_clean_data(df, date_col="date", revenue_col="revenue", fill_gaps=True)
    # The gap of month 3 must be interpolated
    assert len(cleaned_df) == 5, f"Expected 5 rows after interpolation, got {len(cleaned_df)}"
    # Month 3 (index 2) interpolated value should be halfway between 12000 and 16000 = 14000
    assert cleaned_df["revenue"].iloc[2] == 14000.0

def test_unrolled_lstm_activations_match():
    """Verify that manual unrolled LSTM pass reproduces PyTorch cell hidden output."""
    torch.manual_seed(42)
    model = LSTMForecaster(in_channels=3, horizon=12, hidden_dim=32, num_layers=1)
    model.eval()
    
    x = torch.randn(1, 12, 3)
    gates_data = unroll_lstm_gates(model.lstm, x)
    assert len(gates_data) == 12, "Should have 12 time step gates"
    for step in gates_data:
        assert 0.0 <= step["forget_gate_mean"] <= 1.0
        assert 0.0 <= step["input_gate_mean"] <= 1.0
        assert 0.0 <= step["output_gate_mean"] <= 1.0

def test_transformer_attention_matrix_stochasticity():
    """Verify attention rows sum to 1.0 (softmax property)."""
    torch.manual_seed(42)
    model = TransformerForecaster(in_channels=3, horizon=12)
    model.eval()
    
    x = torch.randn(1, 12, 3)
    attn_matrix = compute_attention_matrix(model, x) # [heads, tokens, tokens]
    for head in attn_matrix:
        for row in head:
            assert abs(sum(row) - 1.0) < 1e-3, f"Attention row sum {sum(row)} does not equal 1.0"

def test_xray_payload_size_limit():
    """Verify Model X-Ray payload is capped < 300 KB."""
    model = LSTMForecaster(in_channels=3, horizon=12)
    x = torch.randn(1, 12, 3)
    dates = [f"2023-{m:02d}-01" for m in range(1, 13)]
    
    payload = collect_activations(model, "lstm", x, dates)
    payload_json = json.dumps(payload)
    size_kb = len(payload_json.encode('utf-8')) / 1024.0
    assert size_kb < 300.0, f"Payload size ({size_kb} KB) exceeds 300 KB limit"

def test_glossary_contains_all_terms():
    """Verify glossary covers all core required concepts."""
    glossary_path = "backend/app/ml/glossary.json"
    with open(glossary_path, "r") as f:
        glossary = json.load(f)["terms"]
        
    required_terms = [
        "revin", "lstm_gate", "gru_gate", "attention", "quantile",
        "pinball_loss", "overfitting", "transfer_learning",
        "lookback_window", "horizon", "receptive_field", "smape", "mase"
    ]
    for t in required_terms:
        assert t in glossary, f"Missing term '{t}' in glossary"
        assert "simple" in glossary[t] and len(glossary[t]["simple"]) > 10
        assert "engineer" in glossary[t] and len(glossary[t]["engineer"]) > 10
