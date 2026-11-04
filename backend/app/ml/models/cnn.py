import torch
import torch.nn as nn
from app.ml.revin import RevIN
from app.ml.losses import sort_quantiles

class CausalConv1dBlock(nn.Module):
    """
    Causal Dilated 1D Convolution Block.
    Padding is placed exclusively on the left to enforce temporal causality (no future leakage).
    """
    def __init__(self, in_channels: int, out_channels: int, kernel_size: int = 3, dilation: int = 1, dropout: float = 0.2):
        super().__init__()
        self.pad_len = (kernel_size - 1) * dilation
        self.conv = nn.Conv1d(
            in_channels,
            out_channels,
            kernel_size=kernel_size,
            dilation=dilation,
            padding=0 # We apply explicit left padding in forward
        )
        self.relu = nn.ReLU()
        self.dropout = nn.Dropout(dropout)
        self.residual = nn.Conv1d(in_channels, out_channels, 1) if in_channels != out_channels else nn.Identity()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        x: [batch, in_channels, seq_len]
        """
        res = self.residual(x)
        # Left pad along time dimension (last dimension)
        padded = nn.functional.pad(x, (self.pad_len, 0))
        out = self.conv(padded)
        out = self.relu(out)
        out = self.dropout(out)
        return out + res

class CNNForecaster(nn.Module):
    """
    1D-CNN (Temporal Convolutional Network) with Reversible Instance Normalization (RevIN).
    
    Structure:
      - 3 Causal Dilated Conv Blocks with dilations d in {1, 2, 4}, channels=32.
      - Receptive field expands exponentially: 1 + 2*(1) + 2*(2) + 2*(4) = 15 months.
      - Adaptive Average Pooling over time -> Linear(32, H * 3).
      - RevIN denormalization and quantile sorting.
    """
    def __init__(self, in_channels: int = 3, horizon: int = 12, num_channels: int = 32, dropout: float = 0.2):
        super().__init__()
        self.in_channels = in_channels
        self.horizon = horizon
        self.num_channels = num_channels
        
        self.revin = RevIN(num_features=1)
        
        self.block1 = CausalConv1dBlock(in_channels, num_channels, kernel_size=3, dilation=1, dropout=dropout)
        self.block2 = CausalConv1dBlock(num_channels, num_channels, kernel_size=3, dilation=2, dropout=dropout)
        self.block3 = CausalConv1dBlock(num_channels, num_channels, kernel_size=3, dilation=4, dropout=dropout)
        
        self.pool = nn.AdaptiveAvgPool1d(1)
        self.head = nn.Linear(num_channels, horizon * 3)

    def forward(self, x: torch.Tensor, sort_output: bool = True) -> torch.Tensor:
        """
        x: [batch, seq_len, in_channels]
        Returns: [batch, horizon, 3]
        """
        rev_raw = x[..., 0:1]
        rev_norm = self.revin.norm(rev_raw)
        
        if x.size(-1) > 1:
            x_norm = torch.cat([rev_norm, x[..., 1:]], dim=-1)
        else:
            x_norm = rev_norm
            
        # Conv1d expects [batch, channels, seq_len]
        h = x_norm.transpose(1, 2)
        h = self.block1(h)
        h = self.block2(h)
        h = self.block3(h)
        
        pooled = self.pool(h).squeeze(-1) # [batch, num_channels]
        pred_norm = self.head(pooled).view(-1, self.horizon, 3) # [batch, horizon, 3]
        
        pred_raw = self.revin.denorm(pred_norm)
        
        if sort_output:
            pred_raw = sort_quantiles(pred_raw)
            
        return pred_raw
