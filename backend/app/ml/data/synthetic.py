import os
import numpy as np
import pandas as pd
from datetime import datetime
from dateutil.relativedelta import relativedelta

def generate_monthly_series(
    n_months: int = 48,
    base_value: float = 50000.0,
    trend_rate: float = 0.005,
    seasonality_amp: float = 0.2,
    noise_std: float = 0.04,
    level_shift: bool = True,
    start_date: str = "2021-01-01",
    seed: int = 42
) -> tuple[pd.Series, np.ndarray, np.ndarray]:
    rng = np.random.RandomState(seed)
    
    # 1. Base trend (linear or damped)
    t = np.arange(n_months)
    trend = 1.0 + trend_rate * t
    
    # 2. Yearly seasonality (12 months cycle, Diwali / Festive Q4 spike)
    month_indices = (np.arange(n_months) % 12) + 1
    # Strong holiday spikes around Oct-Dec (months 10, 11, 12)
    seasonal_pattern = np.sin(2 * np.pi * month_indices / 12) * seasonality_amp
    festive_boost = np.where(np.isin(month_indices, [10, 11, 12]), seasonality_amp * 0.8, 0.0)
    
    # 3. Exogenous drivers (e.g. promo flag)
    promo = rng.binomial(1, 0.25, size=n_months)
    promo_boost = promo * rng.uniform(0.10, 0.25, size=n_months)
    
    # 4. Level shift (e.g. after month 24, business expands)
    shift = np.zeros(n_months)
    if level_shift and n_months > 24:
        shift_point = n_months // 2
        shift[shift_point:] = rng.uniform(0.15, 0.35)
        
    # 5. Gaussian noise
    noise = rng.normal(0, noise_std, size=n_months)
    
    multiplier = np.maximum(0.1, trend + seasonal_pattern + festive_boost + promo_boost + shift + noise)
    revenue = np.round(base_value * multiplier, -2)
    
    # Generate dates
    dt_start = datetime.strptime(start_date, "%Y-%m-%d")
    dates = [dt_start + relativedelta(months=i) for i in range(n_months)]
    date_strs = pd.Series([d.strftime("%Y-%m-%d") for d in dates])
    
    return date_strs, revenue, promo

def generate_demo_datasets(output_dir: str = "data/demo"):
    os.makedirs(output_dir, exist_ok=True)
    
    # 1. Tutor Persona (Freelancer, 36 months, 20k - 60k/mo)
    dates_tutor, rev_tutor, promo_tutor = generate_monthly_series(
        n_months=36,
        base_value=32000.0,
        trend_rate=0.012,
        seasonality_amp=0.25,
        noise_std=0.05,
        start_date="2022-01-01",
        seed=101
    )
    rng_t = np.random.RandomState(101)
    sessions = np.round(rev_tutor / rng_t.uniform(750, 950, size=36)).astype(int)
    df_tutor = pd.DataFrame({
        "date": dates_tutor,
        "revenue": rev_tutor,
        "sessions": sessions,
        "promo": promo_tutor
    })
    df_tutor.to_csv(os.path.join(output_dir, "tutor.csv"), index=False)
    
    # 2. Cafe Persona (Small Business, 48 months, 3 - 8 Lakh/mo)
    dates_cafe, rev_cafe, promo_cafe = generate_monthly_series(
        n_months=48,
        base_value=420000.0,
        trend_rate=0.008,
        seasonality_amp=0.18,
        noise_std=0.04,
        start_date="2021-01-01",
        seed=202
    )
    rng_c = np.random.RandomState(202)
    footfall = np.round(rev_cafe / rng_c.uniform(320, 410, size=48)).astype(int)
    avg_ticket = np.round(rev_cafe / footfall, 2)
    df_cafe = pd.DataFrame({
        "date": dates_cafe,
        "revenue": rev_cafe,
        "footfall": footfall,
        "promo": promo_cafe,
        "avg_ticket": avg_ticket
    })
    df_cafe.to_csv(os.path.join(output_dir, "cafe.csv"), index=False)
    
    # 3. Enterprise Persona (Multi-series, 5 products x 84 months)
    products = ["SaaS-Core", "Analytics-Addon", "Enterprise-Support", "Custom-APIs", "Mobile-Suite"]
    enterprise_rows = []
    for i, prod in enumerate(products):
        base_val = [1800000.0, 950000.0, 1400000.0, 600000.0, 1100000.0][i]
        dates_ent, rev_ent, promo_ent = generate_monthly_series(
            n_months=84,
            base_value=base_val,
            trend_rate=0.015,
            seasonality_amp=0.15,
            noise_std=0.03,
            start_date="2018-01-01",
            seed=303 + i
        )
        rng_e = np.random.RandomState(303 + i)
        ad_spend = np.round(rev_ent * rng_e.uniform(0.08, 0.16, size=84), -2)
        sales_reps = np.round(10 + i*4 + np.arange(84) * 0.15).astype(int)
        
        for d, r, ad, reps in zip(dates_ent, rev_ent, ad_spend, sales_reps):
            enterprise_rows.append({
                "date": d,
                "series_id": prod,
                "revenue": r,
                "ad_spend": ad,
                "sales_reps": reps
            })
            
    df_enterprise = pd.DataFrame(enterprise_rows)
    df_enterprise.to_csv(os.path.join(output_dir, "enterprise.csv"), index=False)
    print(f"Demo datasets generated in {output_dir}")

def generate_pretraining_corpus(n_series: int = 1000, min_len: int = 48, max_len: int = 96, seed: int = 42) -> list[np.ndarray]:
    """
    Generates a corpus of synthetic monthly revenue curves for global pretraining.
    """
    rng = np.random.RandomState(seed)
    series_list = []
    for s_idx in range(n_series):
        length = rng.randint(min_len, max_len + 1)
        base = rng.uniform(15000, 2000000)
        trend = rng.uniform(-0.005, 0.02)
        season_amp = rng.uniform(0.05, 0.35)
        noise = rng.uniform(0.02, 0.08)
        _, rev, _ = generate_monthly_series(
            n_months=length,
            base_value=base,
            trend_rate=trend,
            seasonality_amp=season_amp,
            noise_std=noise,
            seed=seed + s_idx
        )
        series_list.append(rev)
    return series_list

if __name__ == "__main__":
    generate_demo_datasets()
