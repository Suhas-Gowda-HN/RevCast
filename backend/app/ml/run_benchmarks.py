import os
import json
import pandas as pd
import numpy as np
import torch
from app.core.config import settings
from app.ml.models.baselines import SeasonalNaiveModel, ETSModelWrapper
from app.ml.finetune import run_finetuning_pipeline
from app.ml.backtest import run_rolling_backtest
from app.ml.xray import collect_activations
from app.ml.data.loaders import extract_calendar_features

def run_benchmarks():
    print("Running RevCast Benchmark Suite on all 3 Demo Datasets...")
    os.makedirs("results", exist_ok=True)
    os.makedirs("frontend/public", exist_ok=True)
    
    datasets = [
        {"name": "tutor", "path": "data/demo/tutor.csv", "persona": "Tutor (Freelancer)", "currency": "₹"},
        {"name": "cafe", "path": "data/demo/cafe.csv", "persona": "Cafe (Small Business)", "currency": "₹"},
        {"name": "enterprise", "path": "data/demo/enterprise.csv", "persona": "Enterprise (Multi-series)", "currency": "₹"}
    ]
    
    summary_results = []
    
    for ds_info in datasets:
        ds_name = ds_info["name"]
        print(f"\n================ Evaluation: {ds_info['persona']} ================")
        df = pd.read_csv(ds_info["path"])
        
        # If enterprise, select the primary series SaaS-Core for benchmarking
        if "series_id" in df.columns:
            df = df[df["series_id"] == "SaaS-Core"].copy().reset_index(drop=True)
            
        dates = df["date"]
        revenue = df["revenue"].to_numpy(dtype=float)
        
        # Extract drivers if present
        driver_cols = [c for c in df.columns if c not in ["date", "revenue", "series_id"]]
        drivers = df[driver_cols].to_numpy(dtype=float) if driver_cols else None
        
        models_to_test = ["seasonal_naive", "ets", "lstm", "gru", "cnn", "transformer"]
        leaderboard = []
        model_artifacts = {}
        
        for m_key in models_to_test:
            print(f"Testing {m_key}...")
            if m_key == "seasonal_naive":
                b_res = run_rolling_backtest(revenue, dates, m_key, lookback=12, horizon=12)
                leaderboard.append({
                    "model_key": m_key,
                    "model_name": "Seasonal-Naive",
                    "is_baseline": True,
                    **b_res["mean_metrics"]
                })
            elif m_key == "ets":
                b_res = run_rolling_backtest(revenue, dates, m_key, lookback=12, horizon=12)
                leaderboard.append({
                    "model_key": m_key,
                    "model_name": "ETS (Holt-Winters)",
                    "is_baseline": True,
                    **b_res["mean_metrics"]
                })
            else:
                model_obj, b_res, trace, transfer = run_finetuning_pipeline(
                    model_key=m_key,
                    revenue=revenue,
                    dates=dates,
                    drivers=drivers,
                    lookback=12,
                    horizon=12,
                    epochs=12
                )
                model_artifacts[m_key] = (model_obj, b_res, trace, transfer)
                leaderboard.append({
                    "model_key": m_key,
                    "model_name": m_key.upper(),
                    "is_baseline": False,
                    **b_res["mean_metrics"]
                })
                
        # Sort leaderboard by sMAPE ascending, break ties with MAE
        leaderboard.sort(key=lambda x: (x["smape"], x["mae"]))
        for r_idx, item in enumerate(leaderboard):
            item["rank"] = r_idx + 1
            
        best = leaderboard[0]
        print(f"--> BEST MODEL: {best['model_name']} (sMAPE: {best['smape']}%, MAE: {best['mae']})")
        
        ds_res = {
            "dataset": ds_name,
            "persona": ds_info["persona"],
            "best_model": best["model_name"],
            "leaderboard": leaderboard
        }
        summary_results.append(ds_res)
        
        # If cafe dataset, generate frontend/public/demo-xray.json for landing teaser!
        if ds_name == "cafe":
            print("Exporting real Model X-Ray payload to frontend/public/demo-xray.json...")
            # Use LSTM as standard teaser architecture
            lstm_obj, b_res, trace, transfer = model_artifacts["lstm"]
            calendar = extract_calendar_features(dates)
            ch_list = [revenue[-12:].reshape(-1, 1), calendar[-12:]]
            if drivers is not None:
                ch_list.append(drivers[-12:])
            window_t = torch.tensor(np.concatenate(ch_list, axis=1), dtype=torch.float32).unsqueeze(0)
            
            xray_data = collect_activations(lstm_obj, "lstm", window_t, dates.tolist())
            
            # Compute future forecast
            lstm_obj.eval()
            with torch.no_grad():
                pred_fut = lstm_obj(window_t, sort_output=True)[0].cpu().numpy()
                
            demo_xray = {
                "dataset_name": "Cafe Bella Vista",
                "currency": "₹",
                "model_key": "lstm",
                "model_name": "LSTM Neural Memory",
                "stations": xray_data,
                "training_trace": trace,
                "transfer": transfer,
                "forecast": [
                    {"month": f"+{h+1}m", "p10": round(float(pred_fut[h, 0]), 2), "p50": round(float(pred_fut[h, 1]), 2), "p90": round(float(pred_fut[h, 2]), 2)}
                    for h in range(12)
                ],
                "leaderboard": leaderboard
            }
            with open("frontend/public/demo-xray.json", "w") as f:
                json.dump(demo_xray, f, indent=2)
                
    # Save benchmark markdown report in results/
    results_md = "# RevCast Official Benchmark Results\n\n"
    results_md += "Evaluated on all three built-in persona datasets with rolling-origin walk-forward backtest (12-month horizon).\n\n"
    
    for item in summary_results:
        results_md += f"## {item['persona']}\n"
        results_md += f"**Winning Model:** {item['best_model']}\n\n"
        results_md += "| Rank | Model | Type | sMAPE (%) | MAE | RMSE | Coverage (P10–P90) |\n"
        results_md += "|---|---|---|---|---|---|---|\n"
        for lb in item["leaderboard"]:
            m_type = "Baseline" if lb["is_baseline"] else "Deep Learning"
            results_md += f"| {lb['rank']} | {lb['model_name']} | {m_type} | {lb['smape']}% | {lb['mae']:,.0f} | {lb['rmse']:,.0f} | {lb['coverage']}% |\n"
        results_md += "\n"
        
    with open("results/benchmarks.md", "w") as f:
        f.write(results_md)
        
    with open("results/benchmarks.json", "w") as f:
        json.dump(summary_results, f, indent=2)
        
    print("\nBenchmark report written to results/benchmarks.md and results/benchmarks.json.")

if __name__ == "__main__":
    run_benchmarks()
