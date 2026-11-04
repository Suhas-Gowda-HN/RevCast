# RevCast Pretraining Datasets

RevCast supports two data sources for training global base deep forecasting models:

## 1. Synthetic Corpus Generator (Default, Offline Ready)
The project comes with a built-in multi-series synthetic time series generator (`app.ml.data.synthetic.generate_pretraining_corpus`):
- Produces realistic monthly revenue series featuring linear/damped trends, 12-month seasonality, Q4 festive/holiday boosts, marketing promo multipliers, and occasional level shifts.
- Offline-ready and automatically creates the three built-in benchmark datasets:
  - `data/demo/tutor.csv` (Freelancer, 36 months)
  - `data/demo/cafe.csv` (Small business, 48 months)
  - `data/demo/enterprise.csv` (Multi-series, 5 products × 84 months)

Run pretraining anytime via:
```bash
python -m app.ml.pretrain --series 100 --epochs 15
```

## 2. M4 Competition Dataset (Monthly Subset)
For large-scale real-world pretraining on ~48,000 monthly series from the M4 Competition:
1. Download `Monthly-train.csv` from the official M4 dataset repository:
   - URL: https://github.com/Mcompetitions/M4-methods/tree/master/Dataset/Train
2. Place `Monthly-train.csv` into `data/m4/`.
3. Run the pretrainer pointing to the directory:
   ```bash
   python -m app.ml.pretrain --m4-path data/m4/Monthly-train.csv
   ```
