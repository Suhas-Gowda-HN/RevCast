# RevCast Official Benchmark Results

Evaluated on all three built-in persona datasets with rolling-origin walk-forward backtest (12-month horizon).

## Tutor (Freelancer)
**Winning Model:** ETS (Holt-Winters)

| Rank | Model | Type | sMAPE (%) | MAE | RMSE | Coverage (P10–P90) |
|---|---|---|---|---|---|---|
| 1 | ETS (Holt-Winters) | Baseline | 11.46% | 5,967 | 7,191 | 56.3% |
| 2 | TRANSFORMER | Deep Learning | 14.4% | 7,554 | 8,934 | 10.4% |
| 3 | GRU | Deep Learning | 19.68% | 10,049 | 11,280 | 4.2% |
| 4 | Seasonal-Naive | Baseline | 19.94% | 9,938 | 10,806 | 18.8% |
| 5 | LSTM | Deep Learning | 20.02% | 10,209 | 11,392 | 2.1% |
| 6 | CNN | Deep Learning | 108.04% | 43,413 | 53,018 | 62.5% |

## Cafe (Small Business)
**Winning Model:** TRANSFORMER

| Rank | Model | Type | sMAPE (%) | MAE | RMSE | Coverage (P10–P90) |
|---|---|---|---|---|---|---|
| 1 | TRANSFORMER | Deep Learning | 8.95% | 57,181 | 69,701 | 52.8% |
| 2 | GRU | Deep Learning | 10.05% | 64,133 | 77,090 | 11.1% |
| 3 | LSTM | Deep Learning | 10.16% | 64,800 | 77,443 | 10.2% |
| 4 | ETS (Holt-Winters) | Baseline | 10.56% | 73,364 | 80,192 | 52.8% |
| 5 | Seasonal-Naive | Baseline | 10.68% | 64,154 | 78,245 | 73.1% |
| 6 | CNN | Deep Learning | 175.4% | 11,426,122 | 13,305,667 | 66.7% |

## Enterprise (Multi-series)
**Winning Model:** ETS (Holt-Winters)

| Rank | Model | Type | sMAPE (%) | MAE | RMSE | Coverage (P10–P90) |
|---|---|---|---|---|---|---|
| 1 | ETS (Holt-Winters) | Baseline | 4.35% | 178,402 | 203,001 | 70.4% |
| 2 | TRANSFORMER | Deep Learning | 5.45% | 222,001 | 271,819 | 78.7% |
| 3 | GRU | Deep Learning | 6.97% | 279,941 | 327,394 | 8.3% |
| 4 | LSTM | Deep Learning | 7.32% | 293,633 | 342,844 | 6.5% |
| 5 | Seasonal-Naive | Baseline | 7.54% | 294,802 | 356,550 | 79.6% |
| 6 | CNN | Deep Learning | 199.85% | 11,598,330,256 | 15,742,760,607 | 63.0% |

