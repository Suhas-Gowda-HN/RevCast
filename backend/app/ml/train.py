import copy
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from app.ml.losses import PinballLoss, sort_quantiles

def train_forecaster(
    model: nn.Module,
    train_loader: DataLoader,
    val_loader: DataLoader,
    snapshot_x: torch.Tensor,
    max_epochs: int = 30,
    lr: float = 1e-3,
    weight_decay: float = 1e-4,
    patience: int = 5,
    device: str = "cpu"
) -> tuple[nn.Module, dict]:
    """
    Trains a deep forecaster with AdamW, ReduceLROnPlateau, gradient clipping,
    and early stopping.
    Captures training trace with per-epoch snapshots for X-Ray Station 6 replay.
    """
    model.to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=weight_decay)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode='min', factor=0.5, patience=3)
    criterion = PinballLoss(quantiles=[0.1, 0.5, 0.9])
    
    best_loss = float('inf')
    best_epoch = 0
    best_weights = copy.deepcopy(model.state_dict())
    no_improve = 0
    
    epochs_trace = []
    
    if snapshot_x.dim() == 2:
        snapshot_x = snapshot_x.unsqueeze(0)
    snapshot_x = snapshot_x.to(device)
    
    for epoch in range(1, max_epochs + 1):
        # 1. Training step
        model.train()
        train_losses = []
        for x_b, y_b in train_loader:
            x_b, y_b = x_b.to(device), y_b.to(device)
            optimizer.zero_grad()
            preds = model(x_b, sort_output=False) # [batch, H, 3]
            loss = criterion(preds, y_b)
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            train_losses.append(loss.item())
            
        train_loss = float(sum(train_losses) / max(1, len(train_losses)))
        
        # 2. Validation step
        model.eval()
        val_losses = []
        with torch.no_grad():
            for x_v, y_v in val_loader:
                x_v, y_v = x_v.to(device), y_v.to(device)
                preds_v = model(x_v, sort_output=False)
                loss_v = criterion(preds_v, y_v)
                val_losses.append(loss_v.item())
                
        val_loss = float(sum(val_losses) / max(1, len(val_losses)))
        current_lr = optimizer.param_groups[0]['lr']
        scheduler.step(val_loss)
        
        # 3. Snapshot of prediction on reference window for Station 6 replay
        with torch.no_grad():
            snap_pred = model(snapshot_x, sort_output=True)[0].cpu().numpy()
            p10 = [round(float(v), 2) for v in snap_pred[:, 0]]
            p50 = [round(float(v), 2) for v in snap_pred[:, 1]]
            p90 = [round(float(v), 2) for v in snap_pred[:, 2]]
            
        epochs_trace.append({
            "epoch": epoch,
            "train_loss": round(train_loss, 4),
            "val_loss": round(val_loss, 4),
            "lr": round(current_lr, 6),
            "snapshot": {
                "p10": p10,
                "p50": p50,
                "p90": p90
            }
        })
        
        # Early stopping check
        if val_loss < best_loss - 1e-4:
            best_loss = val_loss
            best_epoch = epoch
            best_weights = copy.deepcopy(model.state_dict())
            no_improve = 0
        else:
            no_improve += 1
            if no_improve >= patience:
                break
                
    # Restore best weights
    model.load_state_dict(best_weights)
    model.eval()
    
    trace_result = {
        "epochs": epochs_trace,
        "best_epoch": best_epoch,
        "best_val_loss": round(best_loss, 4),
        "total_epochs": len(epochs_trace)
    }
    
    return model, trace_result
