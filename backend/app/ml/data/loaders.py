import numpy as np
import pandas as pd
import torch
from torch.utils.data import Dataset, DataLoader

class TimeSeriesWindowDataset(Dataset):
    """
    Sliding window dataset for time series forecasting.
    Each sample:
      x: [L, channels] (revenue channel, sin(month), cos(month), + drivers)
      y: [H] (future revenue)
    """
    def __init__(self, x_windows: np.ndarray, y_windows: np.ndarray):
        self.x = torch.tensor(x_windows, dtype=torch.float32)
        self.y = torch.tensor(y_windows, dtype=torch.float32)

    def __len__(self):
        return len(self.x)

    def __getitem__(self, idx):
        return self.x[idx], self.y[idx]

def extract_calendar_features(dates: pd.Series) -> np.ndarray:
    """
    Computes sin/cos cyclic features for month of the year (1..12).
    Returns array of shape [N, 2].
    """
    months = pd.to_datetime(dates).dt.month.to_numpy()
    sin_month = np.sin(2.0 * np.pi * months / 12.0)
    cos_month = np.cos(2.0 * np.pi * months / 12.0)
    return np.stack([sin_month, cos_month], axis=-1)

def create_windows(
    revenue: np.ndarray,
    dates: pd.Series,
    drivers: np.ndarray = None,
    lookback: int = 12,
    horizon: int = 12,
    stride: int = 1
) -> tuple[np.ndarray, np.ndarray]:
    """
    Creates input windows [N_samples, L, channels] and targets [N_samples, H].
    Channel 0 is always revenue.
    Channels 1, 2 are sin(month) and cos(month).
    Remaining channels are exogenous driver columns.
    """
    n = len(revenue)
    if n < lookback + horizon:
        raise ValueError(f"Series length ({n}) is less than lookback ({lookback}) + horizon ({horizon})")

    calendar = extract_calendar_features(dates)
    
    # Assemble all channel features [N, channels]
    channels_list = [revenue.reshape(-1, 1), calendar]
    if drivers is not None and drivers.size > 0:
        if drivers.ndim == 1:
            drivers = drivers.reshape(-1, 1)
        channels_list.append(drivers)
    all_features = np.concatenate(channels_list, axis=1)

    x_list, y_list = [], []
    for t in range(lookback, n - horizon + 1, stride):
        x_window = all_features[t - lookback:t]
        y_window = revenue[t:t + horizon]
        x_list.append(x_window)
        y_list.append(y_window)

    return np.array(x_list, dtype=np.float32), np.array(y_list, dtype=np.float32)

def prepare_train_val_dataloaders(
    revenue: np.ndarray,
    dates: pd.Series,
    drivers: np.ndarray = None,
    lookback: int = 12,
    horizon: int = 12,
    batch_size: int = 32
) -> tuple[DataLoader, DataLoader, int]:
    """
    Splits time series strictly chronologically.
    Last H observations are held out for validation.
    Returns (train_loader, val_loader, num_input_channels).
    """
    n = len(revenue)
    # Chronological split: train has revenue[:-horizon], val has full revenue with target on last horizon
    train_rev = revenue[:-horizon]
    train_dates = dates.iloc[:-horizon]
    train_drivers = drivers[:-horizon] if drivers is not None else None
    
    x_train, y_train = create_windows(train_rev, train_dates, train_drivers, lookback=lookback, horizon=horizon)
    x_val, y_val = create_windows(revenue, dates, drivers, lookback=lookback, horizon=horizon)
    
    # Use only the final available window for pure validation
    if len(x_val) > 0:
        x_val = x_val[-1:]
        y_val = y_val[-1:]
    else:
        x_val, y_val = x_train[-1:], y_train[-1:]

    train_dataset = TimeSeriesWindowDataset(x_train, y_train)
    val_dataset = TimeSeriesWindowDataset(x_val, y_val)
    
    train_loader = DataLoader(train_dataset, batch_size=min(batch_size, len(train_dataset)), shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=1, shuffle=False)
    
    num_channels = x_train.shape[-1]
    return train_loader, val_loader, num_channels
