import torch
import torch.nn as nn
import numpy as np

def unroll_lstm_gates(lstm_layer: nn.LSTM, x: torch.Tensor) -> dict:
    """
    Manually unrolls an LSTM layer along time steps using PyTorch trained weight matrices:
      W_ih: [4 * hidden_dim, in_channels]
      W_hh: [4 * hidden_dim, hidden_dim]
      b_ih: [4 * hidden_dim]
      b_hh: [4 * hidden_dim]
    Returns per-step gates (f, i, g, o) and hidden states (h, c).
    """
    hidden_dim = lstm_layer.hidden_size
    w_ih = lstm_layer.weight_ih_l0.detach()
    w_hh = lstm_layer.weight_hh_l0.detach()
    b_ih = lstm_layer.bias_ih_l0.detach()
    b_hh = lstm_layer.bias_hh_l0.detach()
    
    seq_len = x.size(1)
    h_t = torch.zeros(1, hidden_dim)
    c_t = torch.zeros(1, hidden_dim)
    
    steps_data = []
    
    for t in range(seq_len):
        x_t = x[0, t:t+1, :] # [1, in_channels]
        gates = torch.matmul(x_t, w_ih.t()) + b_ih + torch.matmul(h_t, w_hh.t()) + b_hh
        gates = gates.squeeze(0) # [4 * hidden_dim]
        
        i_gate = torch.sigmoid(gates[0:hidden_dim])
        f_gate = torch.sigmoid(gates[hidden_dim:2*hidden_dim])
        g_gate = torch.tanh(gates[2*hidden_dim:3*hidden_dim]) # cell candidate
        o_gate = torch.sigmoid(gates[3*hidden_dim:4*hidden_dim])
        
        c_t = f_gate * c_t + i_gate * g_gate
        h_t = o_gate * torch.tanh(c_t)
        
        steps_data.append({
            "step": t,
            "forget_gate_mean": round(float(f_gate.mean()), 4),
            "input_gate_mean": round(float(i_gate.mean()), 4),
            "output_gate_mean": round(float(o_gate.mean()), 4),
            "candidate_mean": round(float(g_gate.mean()), 4),
            "hidden_norm": round(float(torch.norm(h_t)), 4),
            "hidden_sample": [round(float(v), 4) for v in h_t[0, :8]],
            "forget_sample": [round(float(v), 4) for v in f_gate[:8]],
            "input_sample": [round(float(v), 4) for v in i_gate[:8]],
            "output_sample": [round(float(v), 4) for v in o_gate[:8]]
        })
        
    return steps_data

def unroll_gru_gates(gru_layer: nn.GRU, x: torch.Tensor) -> dict:
    """
    Manually unrolls a GRU layer along time steps:
      Reset gate r_t, Update gate z_t, Candidate n_t, Hidden state h_t.
    """
    hidden_dim = gru_layer.hidden_size
    w_ih = gru_layer.weight_ih_l0.detach()
    w_hh = gru_layer.weight_hh_l0.detach()
    b_ih = gru_layer.bias_ih_l0.detach()
    b_hh = gru_layer.bias_hh_l0.detach()
    
    seq_len = x.size(1)
    h_t = torch.zeros(1, hidden_dim)
    
    steps_data = []
    
    for t in range(seq_len):
        x_t = x[0, t:t+1, :]
        gi = torch.matmul(x_t, w_ih.t()) + b_ih
        gh = torch.matmul(h_t, w_hh.t()) + b_hh
        gi = gi.squeeze(0)
        gh = gh.squeeze(0)
        
        r_gate = torch.sigmoid(gi[0:hidden_dim] + gh[0:hidden_dim])
        z_gate = torch.sigmoid(gi[hidden_dim:2*hidden_dim] + gh[hidden_dim:2*hidden_dim])
        n_gate = torch.tanh(gi[2*hidden_dim:3*hidden_dim] + r_gate * gh[2*hidden_dim:3*hidden_dim])
        h_t = (1 - z_gate) * n_gate + z_gate * h_t
        
        steps_data.append({
            "step": t,
            "reset_gate_mean": round(float(r_gate.mean()), 4),
            "update_gate_mean": round(float(z_gate.mean()), 4),
            "candidate_mean": round(float(n_gate.mean()), 4),
            "hidden_norm": round(float(torch.norm(h_t)), 4),
            "reset_sample": [round(float(v), 4) for v in r_gate[:8]],
            "update_sample": [round(float(v), 4) for v in z_gate[:8]],
            "hidden_sample": [round(float(v), 4) for v in h_t[0, :8]]
        })
        
    return steps_data

def compute_attention_matrix(model, x: torch.Tensor) -> list:
    """
    Extracts multi-head self-attention query-key dot product weights for PatchTST-lite.
    Returns attention matrix [heads, tokens, tokens].
    """
    model.eval()
    with torch.no_grad():
        rev_norm = model.revin.norm(x[..., 0:1])
        x_norm = torch.cat([rev_norm, x[..., 1:]], dim=-1) if x.size(-1) > 1 else rev_norm
        
        batch_size, seq_len, _ = x_norm.shape
        patches = []
        for i in range(0, seq_len - model.patch_size + 1, model.stride):
            patches.append(x_norm[:, i:i + model.patch_size, :].reshape(batch_size, -1))
        tokens = model.patch_proj(torch.stack(patches, dim=1))
        tokens = model.pos_encoder(tokens)
        
        # Attention from first encoder layer self_attn
        first_layer = model.transformer_encoder.layers[0]
        q = first_layer.self_attn.in_proj_weight[:model.d_model, :]
        k = first_layer.self_attn.in_proj_weight[model.d_model:2*model.d_model, :]
        
        # Compute multi-head attention map
        nhead = first_layer.self_attn.num_heads
        head_dim = model.d_model // nhead
        
        proj_q = torch.matmul(tokens, q.t()).view(batch_size, -1, nhead, head_dim).transpose(1, 2)
        proj_k = torch.matmul(tokens, k.t()).view(batch_size, -1, nhead, head_dim).transpose(1, 2)
        
        scores = torch.matmul(proj_q, proj_k.transpose(-2, -1)) / np.sqrt(head_dim)
        attn_weights = torch.softmax(scores, dim=-1)[0].detach().cpu().numpy() # [nhead, tokens, tokens]
        
        return np.round(attn_weights, 4).tolist()

def collect_cnn_feature_maps(model, x: torch.Tensor) -> dict:
    """
    Collects 1D-CNN (TCN) intermediate layer feature maps and kernels across dilations 1, 2, 4.
    """
    model.eval()
    with torch.no_grad():
        rev_norm = model.revin.norm(x[..., 0:1])
        x_norm = torch.cat([rev_norm, x[..., 1:]], dim=-1) if x.size(-1) > 1 else rev_norm
        h = x_norm.transpose(1, 2)
        
        # Block 1 (dilation 1)
        res1 = model.block1.residual(h)
        pad1 = nn.functional.pad(h, (model.block1.pad_len, 0))
        c1 = model.block1.conv(pad1)
        act1 = model.block1.relu(c1) + res1
        
        # Block 2 (dilation 2)
        res2 = model.block2.residual(act1)
        pad2 = nn.functional.pad(act1, (model.block2.pad_len, 0))
        c2 = model.block2.conv(pad2)
        act2 = model.block2.relu(c2) + res2
        
        # Block 3 (dilation 4)
        res3 = model.block3.residual(act2)
        pad3 = nn.functional.pad(act2, (model.block3.pad_len, 0))
        c3 = model.block3.conv(pad3)
        act3 = model.block3.relu(c3) + res3
        
        return {
            "receptive_field_steps": [1, 3, 7, 15],
            "layer_1_mean_activations": np.round(act1[0].mean(dim=0).cpu().numpy(), 4).tolist(),
            "layer_2_mean_activations": np.round(act2[0].mean(dim=0).cpu().numpy(), 4).tolist(),
            "layer_3_mean_activations": np.round(act3[0].mean(dim=0).cpu().numpy(), 4).tolist(),
            "sample_kernel_weights": np.round(model.block1.conv.weight[0, 0].cpu().numpy(), 4).tolist()
        }

def collect_activations(model: nn.Module, model_key: str, window_tensor: torch.Tensor, dates: list[str]) -> dict:
    """
    Primary X-Ray Hook Dispatcher:
    Extracts real internal representations for the selected deep architecture.
    """
    model.eval()
    window = window_tensor.clone()
    if window.dim() == 2:
        window = window.unsqueeze(0) # [1, L, channels]
        
    # Station 1: Window representation
    raw_revenue = window[0, :, 0].detach().cpu().numpy().tolist()
    
    # Station 2: RevIN normalisation stats
    mean_val = float(window[0, :, 0].mean())
    std_val = float(window[0, :, 0].std() + 1e-5)
    normalized_revenue = [round((val - mean_val) / std_val, 4) for val in raw_revenue]
    
    # Calendar clock
    calendar_clock = []
    for t, d_str in enumerate(dates[-len(raw_revenue):]):
        sin_val = round(float(window[0, t, 1]), 4) if window.size(-1) > 1 else 0.0
        cos_val = round(float(window[0, t, 2]), 4) if window.size(-1) > 2 else 0.0
        calendar_clock.append({"date": d_str, "sin": sin_val, "cos": cos_val})
        
    station_data = {
        "station_1": {
            "raw_revenue": raw_revenue,
            "lookback_len": len(raw_revenue),
            "dates": dates[-len(raw_revenue):]
        },
        "station_2": {
            "mean": round(mean_val, 2),
            "std": round(std_val, 2),
            "normalized_revenue": normalized_revenue,
            "calendar_clock": calendar_clock
        },
        "station_3": {}
    }
    
    # Station 3: Architecture specific internals
    if model_key == "lstm":
        rev_norm = model.revin.norm(window[..., 0:1])
        x_norm = torch.cat([rev_norm, window[..., 1:]], dim=-1) if window.size(-1) > 1 else rev_norm
        gates = unroll_lstm_gates(model.lstm, x_norm)
        station_data["station_3"] = {
            "architecture": "LSTM",
            "type": "recurrent_gates",
            "gates_timeline": gates
        }
    elif model_key == "gru":
        rev_norm = model.revin.norm(window[..., 0:1])
        x_norm = torch.cat([rev_norm, window[..., 1:]], dim=-1) if window.size(-1) > 1 else rev_norm
        gates = unroll_gru_gates(model.gru, x_norm)
        station_data["station_3"] = {
            "architecture": "GRU",
            "type": "recurrent_gates",
            "gates_timeline": gates
        }
    elif model_key == "cnn":
        station_data["station_3"] = {
            "architecture": "1D-CNN (TCN)",
            "type": "causal_convolutions",
            "conv_maps": collect_cnn_feature_maps(model, window)
        }
    elif model_key == "transformer":
        attn_matrix = compute_attention_matrix(model, window)
        station_data["station_3"] = {
            "architecture": "PatchTST-Lite",
            "type": "attention_heatmap",
            "num_heads": len(attn_matrix),
            "num_patches": len(attn_matrix[0]),
            "attention_matrix": attn_matrix
        }
        
    return station_data
