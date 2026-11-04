import math
import torch
import torch.nn as nn
from app.ml.revin import RevIN
from app.ml.losses import sort_quantiles

class SinusoidalPositionalEncoding(nn.Module):
    def __init__(self, d_model: int, max_len: int = 100):
        super().__init__()
        pe = torch.zeros(max_len, d_model)
        position = torch.arange(0, max_len, dtype=torch.float).unsqueeze(1)
        div_term = torch.exp(torch.arange(0, d_model, 2).float() * (-math.log(10000.0) / d_model))
        pe[:, 0::2] = torch.sin(position * div_term)
        pe[:, 1::2] = torch.cos(position * div_term)
        self.register_buffer('pe', pe.unsqueeze(0))

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x is [batch, seq_len, d_model]
        return x + self.pe[:, :x.size(1)]

class TransformerForecaster(nn.Module):
    """
    PatchTST-Lite Transformer Forecaster with Multi-Head Self-Attention.
    
    1. Input: [batch, L, channels]
    2. RevIN normalization on revenue channel.
    3. Patching: splits length L into overlapping sub-series patches of length P=3 with stride S=1.
       Number of tokens N_tokens = (L - P) // S + 1. (e.g. for L=12, P=3, S=1 -> 10 tokens).
    4. Token Embedding: Linear projection of patch [patch_size * channels] -> d_model (64).
    5. Positional Encoding added.
    6. 2 Transformer Encoder Layers (4 attention heads, feedforward dimension 128, dropout 0.1).
    7. Flattened representation -> Linear(N_tokens * d_model, H * 3).
    8. RevIN denormalization and quantile sorting.
    """
    def __init__(
        self,
        in_channels: int = 3,
        horizon: int = 12,
        seq_len: int = 12,
        patch_size: int = 3,
        stride: int = 1,
        d_model: int = 64,
        nhead: int = 4,
        dim_feedforward: int = 128,
        num_layers: int = 2,
        dropout: float = 0.1
    ):
        super().__init__()
        self.in_channels = in_channels
        self.horizon = horizon
        self.seq_len = seq_len
        self.patch_size = patch_size
        self.stride = stride
        self.d_model = d_model
        
        self.revin = RevIN(num_features=1)
        
        # Calculate number of patches
        self.n_patches = (seq_len - patch_size) // stride + 1
        self.patch_dim = patch_size * in_channels
        
        self.patch_proj = nn.Linear(self.patch_dim, d_model)
        self.pos_encoder = SinusoidalPositionalEncoding(d_model, max_len=self.n_patches + 10)
        
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=d_model,
            nhead=nhead,
            dim_feedforward=dim_feedforward,
            dropout=dropout,
            batch_first=True
        )
        self.transformer_encoder = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        
        self.head = nn.Linear(self.n_patches * d_model, horizon * 3)
        self.last_attention_weights = None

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
            
        batch_size, seq_len, _ = x_norm.shape
        
        # Unfold into patches: [batch, n_patches, patch_size, in_channels]
        patches = []
        for i in range(0, seq_len - self.patch_size + 1, self.stride):
            patch = x_norm[:, i:i + self.patch_size, :].reshape(batch_size, -1)
            patches.append(patch)
        patch_tensor = torch.stack(patches, dim=1) # [batch, n_patches, patch_dim]
        
        tokens = self.patch_proj(patch_tensor) # [batch, n_patches, d_model]
        tokens = self.pos_encoder(tokens)
        
        encoded = self.transformer_encoder(tokens) # [batch, n_patches, d_model]
        flattened = encoded.reshape(batch_size, -1) # [batch, n_patches * d_model]
        
        pred_norm = self.head(flattened).view(-1, self.horizon, 3)
        pred_raw = self.revin.denorm(pred_norm)
        
        if sort_output:
            pred_raw = sort_quantiles(pred_raw)
            
        return pred_raw
