import re
import numpy as np
import pandas as pd
from datetime import datetime
from dateutil.relativedelta import relativedelta
from app.schemas.dataset import QualityReport, QualityCheckItem, SchemaInfo

def clean_currency_string(val) -> float:
    if pd.isna(val):
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    val_str = str(val).strip()
    # Remove currency symbols and commas
    cleaned = re.sub(r"[₹$€£,\s]", "", val_str)
    try:
        return float(cleaned)
    except ValueError:
        return 0.0

def detect_columns(df: pd.DataFrame) -> SchemaInfo:
    date_col = None
    revenue_col = None
    series_id_col = None
    driver_cols = []
    
    # 1. Detect date column
    for col in df.columns:
        col_lower = str(col).lower()
        if any(keyword in col_lower for keyword in ["date", "month", "time", "period", "ds"]):
            date_col = col
            break
            
    if not date_col:
        # Check first column or inspect values
        date_col = df.columns[0]
        
    # 2. Detect series_id column
    for col in df.columns:
        col_lower = str(col).lower()
        if any(keyword in col_lower for keyword in ["series", "product", "category", "region", "store", "group"]):
            series_id_col = col
            break
            
    # 3. Detect revenue column
    for col in df.columns:
        if col == date_col or col == series_id_col:
            continue
        col_lower = str(col).lower()
        if any(keyword in col_lower for keyword in ["revenue", "sales", "amount", "total", "income", "val", "y"]):
            revenue_col = col
            break
            
    if not revenue_col:
        # Pick the first numeric-like column that is not date or series
        for col in df.columns:
            if col != date_col and col != series_id_col:
                revenue_col = col
                break
                
    # 4. Remaining columns are external drivers
    for col in df.columns:
        if col not in [date_col, revenue_col, series_id_col]:
            driver_cols.append(col)
            
    return SchemaInfo(
        date_col=date_col,
        revenue_col=revenue_col or df.columns[-1],
        series_id_col=series_id_col,
        driver_cols=driver_cols,
        currency_symbol="₹"
    )

def inspect_and_clean_data(
    df: pd.DataFrame,
    date_col: str,
    revenue_col: str,
    series_id_col: str = None,
    driver_cols: list[str] = [],
    outlier_action: str = "keep",
    fill_gaps: bool = True
) -> tuple[pd.DataFrame, QualityReport]:
    n_raw = len(df)
    checks = []
    
    # 1. Parse dates
    df_clean = df.copy()
    df_clean.columns = [str(c).strip().lstrip("\ufeff") for c in df_clean.columns]
    if date_col not in df_clean.columns:
        raise ValueError(f"Date column '{date_col}' not found in CSV.")
    if revenue_col not in df_clean.columns:
        raise ValueError(f"Revenue column '{revenue_col}' not found in CSV.")

    df_clean[date_col] = pd.to_datetime(df_clean[date_col], errors="coerce", format="mixed")
    invalid_dates = int(df_clean[date_col].isna().sum())
    if invalid_dates > 0:
        df_clean = df_clean.dropna(subset=[date_col])
        checks.append(QualityCheckItem(
            name="Invalid Dates",
            passed=False,
            message=f"Removed {invalid_dates} rows with unparseable dates."
        ))
    else:
        checks.append(QualityCheckItem(
            name="Date Parsing",
            passed=True,
            message="All dates parsed successfully."
        ))

    if df_clean.empty:
        raise ValueError("No valid dates could be parsed from the CSV file. Please use formats like YYYY-MM-DD or MM/DD/YYYY.")
        
    # Standardize dates to start of month
    df_clean["month_start"] = df_clean[date_col].dt.strftime("%Y-%m-01")
    
    # Clean revenue values
    df_clean[revenue_col] = df_clean[revenue_col].apply(clean_currency_string)
    
    # Clean drivers
    for d_col in driver_cols:
        if d_col in df_clean.columns:
            df_clean[d_col] = pd.to_numeric(df_clean[d_col], errors="coerce").fillna(0.0)
            
    # Check negative revenue
    neg_count = int((df_clean[revenue_col] < 0).sum())
    if neg_count > 0:
        checks.append(QualityCheckItem(
            name="Negative Revenue (Refunds)",
            passed=True,
            message=f"Found {neg_count} months with negative net revenue (refunds/chargebacks)."
        ))
    else:
        checks.append(QualityCheckItem(
            name="Revenue Validity",
            passed=True,
            message="All revenue figures are non-negative."
        ))
        
    # Aggregate duplicate months by summing revenue and averaging drivers
    group_cols = ["month_start"]
    if series_id_col and series_id_col in df_clean.columns:
        group_cols.append(series_id_col)
        
    agg_rules = {revenue_col: "sum"}
    for d in driver_cols:
        agg_rules[d] = "mean"
        
    df_monthly = df_clean.groupby(group_cols, as_index=False).agg(agg_rules)
    df_monthly["date"] = pd.to_datetime(df_monthly["month_start"])
    df_monthly = df_monthly.sort_values("date").reset_index(drop=True)
    
    # Check history length
    n_clean = len(df_monthly) if not series_id_col else df_monthly.groupby(series_id_col).size().min()
    if n_clean < 12:
        checks.append(QualityCheckItem(
            name="History Length",
            passed=False,
            message=f"History length is {n_clean} months (under 12 months minimum for deep models; baselines only available)."
        ))
    elif n_clean < 24:
        checks.append(QualityCheckItem(
            name="History Length",
            passed=True,
            message=f"History is {n_clean} months (zero-shot transfer mode enabled; fine-tuning recommends ≥24 months)."
        ))
    else:
        checks.append(QualityCheckItem(
            name="History Length",
            passed=True,
            message=f"Strong monthly history of {n_clean} months available for full fine-tuning."
        ))
        
    # Missing months gap check
    gaps = []
    has_gaps = False
    if len(df_monthly) > 1 and not series_id_col:
        full_range = pd.date_range(start=df_monthly["date"].min(), end=df_monthly["date"].max(), freq="MS")
        missing_dates = set(full_range) - set(df_monthly["date"])
        if missing_dates:
            has_gaps = True
            missing_sorted = sorted(list(missing_dates))
            gaps = [d.strftime("%Y-%m") for d in missing_sorted]
            
            # Check maximum continuous gap
            if fill_gaps and len(gaps) <= 3:
                df_monthly = df_monthly.set_index("date").reindex(full_range)
                df_monthly[revenue_col] = df_monthly[revenue_col].interpolate(method="linear")
                for d in driver_cols:
                    df_monthly[d] = df_monthly[d].ffill().bfill()
                df_monthly = df_monthly.reset_index().rename(columns={"index": "date"})
                df_monthly["month_start"] = df_monthly["date"].dt.strftime("%Y-%m-01")
                checks.append(QualityCheckItem(
                    name="Missing Months",
                    passed=True,
                    message=f"Detected and smoothly interpolated {len(gaps)} missing month(s)."
                ))
            else:
                checks.append(QualityCheckItem(
                    name="Missing Months",
                    passed=False,
                    message=f"Found {len(gaps)} missing month gaps: {', '.join(gaps[:4])}..."
                ))
        else:
            checks.append(QualityCheckItem(
                name="Continuity",
                passed=True,
                message="Monthly series is fully continuous without gaps."
            ))
            
    # Outlier detection using rolling median ± 3.5 * MAD
    rev_vals = df_monthly[revenue_col].to_numpy()
    rolling_med = pd.Series(rev_vals).rolling(window=5, min_periods=1, center=True).median()
    abs_diff = np.abs(rev_vals - rolling_med)
    mad = pd.Series(abs_diff).rolling(window=5, min_periods=1, center=True).median().to_numpy()
    mad = np.where(mad == 0, np.std(rev_vals) * 0.1, mad)
    
    threshold = 3.5 * mad
    outlier_mask = abs_diff > threshold
    outlier_indices = np.where(outlier_mask)[0].tolist()
    
    if len(outlier_indices) > 0:
        if outlier_action == "winsorize":
            # Cap outliers at boundary
            upper = rolling_med + threshold
            lower = np.maximum(0.0, rolling_med - threshold)
            rev_vals = np.clip(rev_vals, lower, upper)
            df_monthly[revenue_col] = rev_vals
            checks.append(QualityCheckItem(
                name="Outlier Treatment",
                passed=True,
                message=f"Winsorized {len(outlier_indices)} abnormal revenue spikes to 3.5x MAD boundary."
            ))
        else:
            checks.append(QualityCheckItem(
                name="Outlier Detection",
                passed=True,
                message=f"Flagged {len(outlier_indices)} outlier month(s) (preserved raw values for auditability)."
            ))
    else:
        checks.append(QualityCheckItem(
            name="Outliers",
            passed=True,
            message="No extreme statistical anomalies detected."
        ))
        
    report = QualityReport(
        passed=all(c.passed for c in checks),
        n_rows_raw=n_raw,
        n_rows_clean=len(df_monthly),
        freq_detected="Monthly (MS)",
        has_gaps=has_gaps,
        gaps=gaps,
        outlier_count=len(outlier_indices),
        outlier_indices=outlier_indices,
        negative_revenue_count=neg_count,
        checks=checks
    )
    
    return df_monthly, report
