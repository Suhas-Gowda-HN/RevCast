import os
import json
import io
import html
import pandas as pd
import numpy as np
import torch
from datetime import datetime, timezone
from dateutil.relativedelta import relativedelta
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.models import ForecastJob, Forecast, Dataset
from app.ml.models.baselines import SeasonalNaiveModel, ETSModelWrapper
from app.ml.finetune import run_finetuning_pipeline
from app.ml.backtest import run_rolling_backtest
from app.ml.explain import compute_permutation_importance, compute_stl_decomposition, generate_plain_english_narrative
from app.ml.xray import collect_activations
from app.ml.data.loaders import extract_calendar_features

def run_forecast_job_worker(job_id: str):
    db = SessionLocal()
    job = db.query(ForecastJob).filter(ForecastJob.id == job_id).first()
    if not job:
        db.close()
        return

    try:
        job.status = "running"
        job.progress = 10
        job.stage = "Loading and cleaning dataset"
        db.commit()

        dataset = db.query(Dataset).filter(Dataset.id == job.dataset_id).first()
        df = pd.read_csv(dataset.file_path)
        schema_info = json.loads(dataset.schema_json) if dataset.schema_json else {}

        date_col = schema_info.get("date_col", df.columns[0])
        rev_col = schema_info.get("revenue_col", df.columns[1])
        series_id_col = schema_info.get("series_id_col")
        driver_cols = schema_info.get("driver_cols", [])

        # Filter by series_id if enterprise multi-series
        target_series_id = "total"
        if series_id_col and series_id_col in df.columns:
            # If dataset has series_id, default to first unique series or total
            unique_series = df[series_id_col].dropna().unique().tolist()
            if unique_series:
                target_series_id = str(unique_series[0])
                df = df[df[series_id_col] == target_series_id].copy().reset_index(drop=True)

        dates = df[date_col]
        revenue = df[rev_col].to_numpy(dtype=float)
        drivers = df[driver_cols].to_numpy(dtype=float) if driver_cols else None

        models_requested = json.loads(job.models_json)
        horizon = job.horizon

        job.progress = 25
        job.stage = "Evaluating baseline models"
        db.commit()

        leaderboard = []
        model_artifacts = {}
        forecasts_by_model = {}

        # Future forecast dates
        last_dt = pd.to_datetime(dates.iloc[-1])
        future_dates = [(last_dt + relativedelta(months=i)).strftime("%Y-%m-%d") for i in range(1, horizon + 1)]

        n_models = len(models_requested)
        for idx, m_key in enumerate(models_requested):
            step_progress = int(25 + (idx / n_models) * 50)
            job.progress = step_progress
            job.stage = f"Training and evaluating {m_key.upper()}"
            db.commit()

            if m_key == "seasonal_naive":
                b_res = run_rolling_backtest(revenue, dates, m_key, lookback=12, horizon=horizon)
                model_fit = SeasonalNaiveModel(m=12).fit(revenue)
                pred_fut = model_fit.predict(horizon=horizon)
                leaderboard.append({
                    "model_key": m_key,
                    "model_name": "Seasonal-Naive",
                    "is_baseline": True,
                    **b_res["mean_metrics"]
                })
                forecasts_by_model[m_key] = [
                    {"date": d, "p10": round(float(pred_fut[h, 0]), 2), "p50": round(float(pred_fut[h, 1]), 2), "p90": round(float(pred_fut[h, 2]), 2)}
                    for h, d in enumerate(future_dates)
                ]
                model_artifacts[m_key] = (model_fit, b_res, None, None)

            elif m_key == "ets":
                b_res = run_rolling_backtest(revenue, dates, m_key, lookback=12, horizon=horizon)
                model_fit = ETSModelWrapper(m=12).fit(revenue)
                pred_fut = model_fit.predict(horizon=horizon)
                leaderboard.append({
                    "model_key": m_key,
                    "model_name": "ETS (Holt-Winters)",
                    "is_baseline": True,
                    **b_res["mean_metrics"]
                })
                forecasts_by_model[m_key] = [
                    {"date": d, "p10": round(float(pred_fut[h, 0]), 2), "p50": round(float(pred_fut[h, 1]), 2), "p90": round(float(pred_fut[h, 2]), 2)}
                    for h, d in enumerate(future_dates)
                ]
                model_artifacts[m_key] = (model_fit, b_res, None, None)

            else:
                # Deep learning model with fine-tuning
                model_obj, b_res, trace, transfer = run_finetuning_pipeline(
                    model_key=m_key,
                    revenue=revenue,
                    dates=dates,
                    drivers=drivers,
                    lookback=12,
                    horizon=horizon,
                    epochs=14
                )
                model_artifacts[m_key] = (model_obj, b_res, trace, transfer)
                leaderboard.append({
                    "model_key": m_key,
                    "model_name": m_key.upper(),
                    "is_baseline": False,
                    **b_res["mean_metrics"]
                })

                # Compute future forecast using latest window
                calendar = extract_calendar_features(dates)
                ch_list = [revenue[-12:].reshape(-1, 1), calendar[-12:]]
                if drivers is not None and drivers.size > 0:
                    ch_list.append(drivers[-12:])
                window_t = torch.tensor(np.concatenate(ch_list, axis=1), dtype=torch.float32).unsqueeze(0)

                model_obj.eval()
                with torch.no_grad():
                    pred_fut = model_obj(window_t, sort_output=True)[0].cpu().numpy()

                forecasts_by_model[m_key] = [
                    {"date": d, "p10": round(float(pred_fut[h, 0]), 2), "p50": round(float(pred_fut[h, 1]), 2), "p90": round(float(pred_fut[h, 2]), 2)}
                    for h, d in enumerate(future_dates)
                ]

        job.progress = 80
        job.stage = "Computing explainability and Model X-Ray activations"
        db.commit()

        # Sort leaderboard by sMAPE ascending, tie-breaker MAE
        leaderboard.sort(key=lambda x: (x["smape"], x["mae"]))
        for r_idx, item in enumerate(leaderboard):
            item["rank"] = r_idx + 1

        best_entry = leaderboard[0]
        best_key = best_entry["model_key"]
        best_obj, best_backtest, best_trace, best_transfer = model_artifacts[best_key]

        # Historical points
        history_points = [
            {"date": str(d), "actual": round(float(a), 2)}
            for d, a in zip(dates, revenue)
        ]

        # Feature importance using deep model if available
        importance = {}
        deep_keys = [k for k in ["transformer", "lstm", "gru", "cnn"] if k in model_artifacts]
        selected_deep_key = best_key if best_key in deep_keys else (deep_keys[0] if deep_keys else None)

        calendar = extract_calendar_features(dates)
        ch_list = [revenue[-12:].reshape(-1, 1), calendar[-12:]]
        ch_names = ["revenue", "sin_month", "cos_month"]
        if drivers is not None and drivers.size > 0:
            ch_list.append(drivers[-12:])
            for d_name in driver_cols:
                ch_names.append(d_name)
        ref_window = torch.tensor(np.concatenate(ch_list, axis=1), dtype=torch.float32).unsqueeze(0)

        if selected_deep_key:
            deep_model_obj = model_artifacts[selected_deep_key][0]
            y_target = torch.tensor(revenue[-horizon:], dtype=torch.float32).unsqueeze(0)
            importance = compute_permutation_importance(deep_model_obj, ref_window, y_target, ch_names)

        # Model X-Ray data extraction
        xray_payload = {}
        training_trace_payload = {}
        transfer_payload = {}

        if selected_deep_key:
            deep_model_obj = model_artifacts[selected_deep_key][0]
            xray_payload = collect_activations(deep_model_obj, selected_deep_key, ref_window, dates.tolist())
            training_trace_payload = model_artifacts[selected_deep_key][2] or {}
            transfer_payload = model_artifacts[selected_deep_key][3] or {}

        # Add STL decomposition into backtest object for frontend visual #4
        stl_data = compute_stl_decomposition(revenue, dates.tolist(), period=12)
        combined_backtest = {
            **best_backtest,
            "stl": stl_data["decomposition"]
        }

        # Plain-English narrative
        next_month_p50 = forecasts_by_model[best_key][0]["p50"]
        next_12_total = sum(p["p50"] for p in forecasts_by_model[best_key])
        past_12_total = sum(revenue[-12:]) if len(revenue) >= 12 else sum(revenue)
        yoy_growth_pct = round(((next_12_total - past_12_total) / max(1.0, past_12_total)) * 100, 1)

        narrative_facts = {
            "best_model": best_entry["model_name"],
            "smape": best_entry["smape"],
            "next_month_p50": next_month_p50,
            "next_12_total": next_12_total,
            "yoy_growth_pct": yoy_growth_pct,
            "currency": schema_info.get("currency_symbol", "₹"),
            "is_baseline": best_entry["is_baseline"],
            "top_driver": max(importance.items(), key=lambda x: x[1])[0] if importance else "Seasonal Q4 pattern"
        }
        narrative_text = generate_plain_english_narrative(narrative_facts, settings.ANTHROPIC_API_KEY)

        job.progress = 95
        job.stage = "Persisting forecast results"
        db.commit()

        # Save Forecast object
        forecast_record = Forecast(
            job_id=job.id,
            series_id=target_series_id,
            best_model=best_key,
            leaderboard_json=json.dumps(leaderboard),
            forecast_json=json.dumps({"history": history_points, "forecasts": forecasts_by_model}),
            backtest_json=json.dumps(combined_backtest),
            importance_json=json.dumps(importance),
            loss_curves_json=json.dumps(training_trace_payload),
            narrative_text=narrative_text,
            xray_json=json.dumps(xray_payload),
            training_trace_json=json.dumps(training_trace_payload),
            transfer_json=json.dumps(transfer_payload)
        )
        db.add(forecast_record)

        job.status = "done"
        job.progress = 100
        job.stage = "Completed"
        job.finished_at = datetime.now(timezone.utc)
        db.commit()

    except Exception as e:
        db.rollback()
        job.status = "failed"
        job.error = str(e)
        job.stage = "Failed"
        job.finished_at = datetime.now(timezone.utc)
        db.commit()
    finally:
        db.close()

def generate_pdf_report(forecast: Forecast, dataset: Dataset) -> bytes:
    """
    Generates a clean ReportLab PDF executive summary report.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    # Custom editorial styles
    title_style = ParagraphStyle(
        'EditorialTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#16130F")
    )
    disclaimer_style = ParagraphStyle(
        'EditorialDisclaimer',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#B3261E")
    )
    h2_style = ParagraphStyle(
        'EditorialH2',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#E4491C")
    )
    body_style = ParagraphStyle(
        'EditorialBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#16130F")
    )

    story = []
    story.append(Paragraph("RevCast — Executive Revenue Forecast", title_style))
    story.append(Spacer(1, 6))
    ds_name = html.escape(dataset.name if dataset else "Synthetic Dataset")
    gen_time = forecast.created_at.strftime('%Y-%m-%d %H:%M UTC') if forecast.created_at else "Recent"
    story.append(Paragraph(f"Dataset: {ds_name} | Generated: {gen_time}", body_style))
    story.append(Spacer(1, 8))
    story.append(Paragraph("<b>DEMO / SIMULATION RESULT ONLY:</b> This report was automatically compiled for benchmark demonstration and testing. Projections do not constitute a guaranteed commercial prediction or binding financial advice for real business operations.", disclaimer_style))
    story.append(Spacer(1, 14))

    # Narrative Summary
    story.append(Paragraph("Executive Briefing", h2_style))
    story.append(Spacer(1, 6))
    narrative_raw = forecast.narrative_text or "No briefing available."
    narrative_escaped = html.escape(narrative_raw).replace("\n", "<br/>")
    story.append(Paragraph(narrative_escaped, body_style))
    story.append(Spacer(1, 14))

    # Leaderboard Table
    story.append(Paragraph("Model Evaluation Leaderboard (Rolling Backtest)", h2_style))
    story.append(Spacer(1, 8))

    try:
        leaderboard = json.loads(forecast.leaderboard_json or "[]")
    except Exception:
        leaderboard = []

    table_data = [["Rank", "Model", "Type", "sMAPE (%)", "MAE", "RMSE", "Coverage (P10-P90)"]]
    for item in leaderboard:
        m_type = "Baseline" if item.get("is_baseline") else "Deep Learning"
        table_data.append([
            str(item.get("rank", "-")),
            str(item.get("model_name", "Unknown")),
            m_type,
            f"{item.get('smape', 0.0)}%",
            f"{item.get('mae', 0.0):,.0f}",
            f"{item.get('rmse', 0.0):,.0f}",
            f"{item.get('coverage', 0.0)}%"
        ])

    table = Table(table_data, colWidths=[40, 120, 80, 65, 75, 75, 85])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#F4EFE6")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor("#16130F")),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#D8D0C0")),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
    ]))
    story.append(table)
    story.append(Spacer(1, 18))

    # Forecast Table
    story.append(Paragraph("Upcoming 12-Month Projections (P10, P50, P90)", h2_style))
    story.append(Spacer(1, 8))

    try:
        forecast_data = json.loads(forecast.forecast_json or "{}")
    except Exception:
        forecast_data = {}

    best_forecasts = forecast_data.get("forecasts", {}).get(forecast.best_model, [])
    f_table_data = [["Month Date", "Conservative (P10)", "Expected Median (P50)", "Optimistic (P90)"]]
    for pt in best_forecasts:
        f_table_data.append([
            str(pt.get("date", "-")),
            f"{pt.get('p10', 0.0):,.0f}",
            f"{pt.get('p50', 0.0):,.0f}",
            f"{pt.get('p90', 0.0):,.0f}"
        ])

    f_table = Table(f_table_data, colWidths=[120, 140, 140, 140])
    f_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#F4EFE6")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor("#16130F")),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#D8D0C0")),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
    ]))
    story.append(f_table)

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
