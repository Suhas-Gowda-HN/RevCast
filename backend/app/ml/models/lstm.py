import torch
import torch.nn as nn
from app.ml.revin import RevIN
from app.ml.losses import sort_quantiles

class LSTMForecaster(nn.Module):
    """
    2-Layer LSTM with Reversible Instance Normalization (RevIN) and Direct Multi-Horizon Quantile Head.
    
    Tensor Flow:
      1. Input x: [batch, L, channels] where channel 0 is historical revenue.
      2. RevIN normalizes channel 0: [batch, L, 1] -> normalized, records mean & stdev.
      3. Features passed through 2-layer LSTM (hidden_size=64, dropout=0.2):
         Output: [batch, L, 64], hidden states: (h_n, c_n).
      4. Last step hidden representation h_L: [batch, 64].
      5. Linear projection head: [batch, 64] -> [batch, H * 3].
      6. Reshape: [batch, H, 3] representing (P10, P50, P90).
      7. RevIN denormalizes back to original scale: [batch, H, 3].
      8. Monotonicity guard sorts quantiles: P10 <= P50 <= P90.
    """
    def __init__(self, in_channels: int = 3, horizon: int = 12, hidden_dim: int = 64, num_layers: int = 2, dropout: float = 0.2):
        super().__init__()
        self.in_channels = in_channels
        self.horizon = horizon
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        
        self.revin = RevIN(num_features=1)
        self.lstm = nn.LSTM(
            input_size=in_channels,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0
        )
        self.head = nn.Linear(hidden_dim, horizon * 3)

    def forward(self, x: torch.Tensor, sort_output: bool = True) -> torch.Tensor:
        """
        x: [batch, seq_len, in_channels]
        Returns: [batch, horizon, 3]
        """
        # RevIN on revenue channel (channel 0)
        rev_raw = x[..., 0:1] # [batch, seq_len, 1]
        rev_norm = self.revin.norm(rev_raw)
        
        if x.size(-1) > 1:
            x_norm = torch.cat([rev_norm, x[..., 1:]], dim=-1)
        else:
            x_norm = rev_norm
            
        lstm_out, (h_n, c_n) = self.lstm(x_norm) # lstm_out: [batch, seq_len, hidden_dim]
        last_hidden = lstm_out[:, -1, :] # [batch, hidden_dim]
        
        pred_norm = self.head(last_hidden) # [batch, horizon * 3]
        pred_norm = pred_norm.view(-1, self.horizon, 3) # [batch, horizon, 3]
        
        pred_raw = self.revin.denorm(pred_norm)
        
        if sort_output:
            pred_raw = sort_quantiles(pred_raw)
            
        return pred_raw
