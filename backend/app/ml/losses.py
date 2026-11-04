import torch
import torch.nn as nn

class PinballLoss(nn.Module):
    """
    Quantile (Pinball) Loss for multi-horizon probabilistic forecasting.
    Averages over the target quantiles: τ ∈ {0.1, 0.5, 0.9}.
    """
    def __init__(self, quantiles: list[float] = [0.1, 0.5, 0.9]):
        super().__init__()
        self.quantiles = quantiles

    def forward(self, y_pred: torch.Tensor, y_true: torch.Tensor) -> torch.Tensor:
        """
        y_pred: [batch, horizon, len(quantiles)]
        y_true: [batch, horizon] or [batch, horizon, 1]
        """
        if y_true.dim() == 2:
            y_true = y_true.unsqueeze(-1)
            
        losses = []
        for i, q in enumerate(self.quantiles):
            error = y_true - y_pred[..., i:i+1]
            loss_q = torch.max((q - 1.0) * error, q * error)
            losses.append(loss_q)
            
        total_loss = torch.cat(losses, dim=-1).mean()
        return total_loss

def sort_quantiles(y_pred: torch.Tensor) -> torch.Tensor:
    """
    Enforces the monotonicity guard P10 <= P50 <= P90.
    y_pred: [batch, horizon, 3] or [horizon, 3]
    """
    sorted_pred, _ = torch.sort(y_pred, dim=-1)
    return sorted_pred
