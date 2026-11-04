import torch
import torch.nn as nn

class RevIN(nn.Module):
    """
    Reversible Instance Normalization (RevIN) for Time Series.
    Subtracts instance mean and divides by standard deviation on the input window,
    allowing neural networks to learn representations invariant to scale and level shift,
    and then denormalizes the multi-horizon quantile forecast back to raw currency.
    """
    def __init__(self, num_features: int = 1, eps: float = 1e-5, affine: bool = False):
        super().__init__()
        self.num_features = num_features
        self.eps = eps
        self.affine = affine
        if self.affine:
            self.gamma = nn.Parameter(torch.ones(1, 1, num_features))
            self.beta = nn.Parameter(torch.zeros(1, 1, num_features))
        else:
            self.register_parameter('gamma', None)
            self.register_parameter('beta', None)
            
        self.mean = None
        self.stdev = None

    def norm(self, x: torch.Tensor) -> torch.Tensor:
        """
        x: [batch, seq_len, num_features] or [batch, seq_len]
        Normalizes along the seq_len dimension.
        """
        dim = 1
        self.mean = torch.mean(x, dim=dim, keepdim=True).detach()
        self.stdev = torch.sqrt(torch.var(x, dim=dim, keepdim=True, unbiased=False) + self.eps).detach()
        
        x_norm = (x - self.mean) / self.stdev
        if self.affine:
            x_norm = x_norm * self.gamma + self.beta
        return x_norm

    def denorm(self, x: torch.Tensor, mean: torch.Tensor = None, stdev: torch.Tensor = None) -> torch.Tensor:
        """
        x: [batch, horizon, quantiles]
        Denormalizes using stored or provided instance mean and stdev.
        """
        m = mean if mean is not None else self.mean
        s = stdev if stdev is not None else self.stdev
        
        if m is None or s is None:
            raise RuntimeError("RevIN cannot denorm before norm has been called with saved statistics.")
            
        # Ensure broadcast compatibility with [batch, horizon, quantiles]
        # m, s are [batch, 1, 1] or [batch, 1, num_features]
        if m.dim() == 3 and m.size(-1) > 1:
            m = m[..., 0:1]
            s = s[..., 0:1]
            
        if self.affine:
            x = (x - self.beta) / (self.gamma + self.eps)
        return x * s + m
