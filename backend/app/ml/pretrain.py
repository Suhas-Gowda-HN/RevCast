import os
import argparse
import torch
import numpy as np
import pandas as pd
from app.core.config import settings
from app.ml.data.synthetic import generate_pretraining_corpus
from app.ml.data.loaders import create_windows, TimeSeriesWindowDataset
from app.ml.models.lstm import LSTMForecaster
from app.ml.models.gru import GRUForecaster
from app.ml.models.cnn import CNNForecaster
from app.ml.models.transformer import TransformerForecaster
from app.ml.train import train_forecaster
from torch.utils.data import DataLoader

def get_model(model_key: str, in_channels: int = 3, horizon: int = 12):
    if model_key == "lstm":
        return LSTMForecaster(in_channels=in_channels, horizon=horizon)
    elif model_key == "gru":
        return GRUForecaster(in_channels=in_channels, horizon=horizon)
    elif model_key == "cnn":
        return CNNForecaster(in_channels=in_channels, horizon=horizon)
    elif model_key == "transformer":
        return TransformerForecaster(in_channels=in_channels, horizon=horizon)
    else:
        raise ValueError(f"Unknown model key {model_key}")

def pretrain_models(models: list[str] = ["lstm", "gru", "cnn", "transformer"], n_series: int = 100, max_epochs: int = 15):
    os.makedirs(settings.ARTIFACTS_DIR, exist_ok=True)
    print(f"Generating synthetic pretraining corpus ({n_series} series)...")
    corpus = generate_pretraining_corpus(n_series=n_series, min_len=48, max_len=72)
    
    # Assemble windows across the corpus
    all_x, all_y = [], []
    for s_idx, series in enumerate(corpus):
        dates = pd.date_range(start="2018-01-01", periods=len(series), freq="MS")
        dates_ser = pd.Series([d.strftime("%Y-%m-%d") for d in dates])
        try:
            x_w, y_w = create_windows(series, dates_ser, lookback=12, horizon=12, stride=2)
            all_x.append(x_w)
            all_y.append(y_w)
        except Exception:
            continue
            
    x_total = np.concatenate(all_x, axis=0)
    y_total = np.concatenate(all_y, axis=0)
    
    n_total = len(x_total)
    n_train = int(n_total * 0.85)
    
    train_dataset = TimeSeriesWindowDataset(x_total[:n_train], y_total[:n_train])
    val_dataset = TimeSeriesWindowDataset(x_total[n_train:], y_total[n_train:])
    
    train_loader = DataLoader(train_dataset, batch_size=64, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=64, shuffle=False)
    snapshot_x = torch.tensor(x_total[-1:], dtype=torch.float32)
    
    print(f"Pretraining windows: {n_train} train, {n_total - n_train} val.")
    
    for m_key in models:
        print(f"--> Pretraining {m_key.upper()}...")
        model = get_model(m_key, in_channels=3, horizon=12)
        trained_model, trace = train_forecaster(
            model=model,
            train_loader=train_loader,
            val_loader=val_loader,
            snapshot_x=snapshot_x,
            max_epochs=max_epochs,
            lr=1e-3,
            patience=3
        )
        artifact_path = os.path.join(settings.ARTIFACTS_DIR, f"{m_key}_pretrained.pt")
        torch.save(trained_model.state_dict(), artifact_path)
        print(f"Saved {m_key} weights to {artifact_path} (best val loss: {trace['best_val_loss']})")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", type=str, default="all", choices=["all", "lstm", "gru", "cnn", "transformer"])
    parser.add_argument("--series", type=int, default=50)
    parser.add_argument("--epochs", type=int, default=10)
    args = parser.parse_args()
    
    models_to_train = ["lstm", "gru", "cnn", "transformer"] if args.model == "all" else [args.model]
    pretrain_models(models=models_to_train, n_series=args.series, max_epochs=args.epochs)
