# 09 — Explain It to Others

This document gives you ready-to-use scripts for pitches, job interviews, classroom exams, and a list of 25 tough questions with honest answers.

---

## 1. Pitches and Scripts

### The 30-Second Elevator Pitch
> *"Most business owners guess next year's sales with gut feeling or basic spreadsheets that hide risk. RevCast takes a company's monthly sales CSV and tests modern deep learning models side-by-side with classical statistical baselines. It gives an honest 12-month forecast with a calibrated 80% safety band, and opens a transparent Model X-Ray showing the exact memory gates and weights that created the numbers. No AI buzzwords, no black boxes, just honest financial forecasting."*

---

### The 2-Minute Explanation
> *"Forecasting monthly revenue for a real business is tricky because most companies only have two or three years of history. That is only 24 to 36 data points—far too little to train a deep neural network from scratch without overfitting.
> 
> RevCast solves this with two principles:
> 
> First, it uses **transfer learning** and **RevIN** normalization. The models are pretrained on thousands of synthetic business curves to learn general seasonality, then fine-tuned on the user's specific series with direct multi-horizon outputs.
> 
> Second, RevCast is radically honest. It evaluates six models side-by-side using rolling-origin walk-forward **backtesting**. If a classical statistical baseline like Holt-Winters beats the deep learning model, RevCast crowns the baseline and tells you to use the simpler formula.
> 
> Finally, with the **Model X-Ray**, users can peek inside the neural network to inspect LSTM gate valves, dilated convolution spans, and Transformer attention heatmaps with real numbers from their trained model."*

---

### The 10-Minute Live Demo Script

| Minute | What to Click on Screen | What to Say in Plain Words |
|---|---|---|
| **00:00 - 01:30** | Open `http://localhost:5173`. Scroll down the landing page. | *"Notice the Financial Editorial visual design: hairline rules, warm paper, no generic purple gradients. RevCast looks like an editorial instrument panel."* |
| **01:30 - 03:00** | Click **"Try Demo"** (loads Cafe Bella Vista). | *"We don't need to manually configure a CSV right now. RevCast has loaded 48 months of real cafe sales. It ran a 12-fold rolling backtest across 6 models in 15 seconds."* |
| **03:00 - 05:00** | Point out the **Hero Chart** and **Leaderboard**. | *"Look at the forecast. Black ink is history; signal orange is the 12-month expected forecast (P50). The shaded area is the P10 to P90 uncertainty channel. Notice the leaderboard: PatchTST Transformer won with an 8.95% sMAPE."* |
| **05:00 - 07:30** | Click **"Model X-Ray: On"**. | *"The chart slides left and the Model X-Ray opens. In Station 2, we see RevIN normalizing ₹6.7 lakh down to zero-mean scale. In Station 3, we inspect the actual 12-step gate valves. In Station 6, we can scrub backwards across epochs to see how the forecast morphed during training."* |
| **07:30 - 09:00** | Click **"What-If Scenario"** in the top bar. | *"Now let's simulate business decisions. If the cafe launches a 3-month marketing campaign, we slide the promo bar and watch the revenue delta tick up live via instant forward inference."* |
| **09:00 - 10:00** | Click **"PDF Executive Report"** to download. | *"Finally, the user gets an audited, clean ReportLab PDF to hand to their bank or board of directors."* |

---

## 2. How to Explain to Different Audiences

### To a Non-Technical Customer or Store Owner
> *"Imagine having an experienced financial advisor who looks at your past two years of receipts. They test six different mathematical prediction methods, pick the one that made the fewest mistakes on your past numbers, and hand you an expected sales line with a worst-case and best-case safety cushion."*

### To a Teacher or Academic Examiner
> *"RevCast tackles the sample-efficiency dilemma of short macroeconomic and small-business time series. By combining Reversible Instance Normalization (RevIN) with direct multi-horizon quantile heads trained on asymmetric pinball loss, we mitigate catastrophic scale variance. We benchmark 2 classical baselines against 4 deep architectures (LSTM, GRU, TCN, PatchTST-lite) using rolling-origin walk-forward evaluation, ensuring no future lookahead leakage."*

### To a Technical Interviewer
> *"The backend is an asynchronous FastAPI service orchestrating PyTorch CPU training and statsmodels baselines. Models predict multi-horizon quantiles $\tau \in \{0.1, 0.5, 0.9\}$ directly to avoid recursive error accumulation. We extract live layer activations using PyTorch forward hooks for our custom Model X-Ray visualizer, and bound payloads below 300 KB. The frontend is built in React 18, utilizing Tailwind, Motion, and Recharts."*

---

## 3. 25 Common Questions & Honest Answers

1. **Why not just use Microsoft Excel?**
   Excel has simple linear trendlines, but cannot easily handle multi-seasonal cycles, asymmetric quantile uncertainty bands, or train deep sequence models with walk-forward backtests.
2. **Is the AI always right?**
   No. No model can predict the future with 100% certainty. That is why RevCast provides an 80% confidence interval (P10 to P90) rather than a single over-confident guess.
3. **Does the neural network always beat classical math?**
   No. On our Tutor dataset (36 months), classical Holt-Winters ETS beat the deep networks with an 11.46% error rate. RevCast is honest and surfaces the baseline victory.
4. **What is sMAPE?**
   Symmetric Mean Absolute Percentage Error. It measures how many percentage points the forecast missed reality by. An 8% sMAPE means your guesses were within 8% of actual sales on average.
5. **Why direct multi-horizon forecasting instead of recursive?**
   Recursive models predict month 1, then feed that guess back in to predict month 2. Mistakes snowball quickly. Direct multi-horizon heads predict all 12 future months in one pass.
6. **What is RevIN?**
   Reversible Instance Normalization. It subtracts the window mean and divides by standard deviation so the neural network only looks at the relative wave shape, then translates answers back to currency.
7. **What is Pinball Loss?**
   A special scoring formula that penalizes under-predictions differently from over-predictions, allowing the model to learn 10th and 90th percentiles.
8. **Why are there no purple gradients or robot icons?**
   RevCast follows "Financial Editorial" design rules: high-contrast paper and ink, hairline rules, and zero generic AI marketing tropes.
9. **Can it handle daily data?**
   The cleaning pipeline automatically aggregates daily and weekly transactions into monthly totals by summing them up.
10. **What happens if a month is missing from my CSV?**
    If 1 or 2 months are missing, RevCast smoothly interpolates them. If 4 or more months are missing, it flags a structural gap alert.
11. **How are outliers handled?**
    It detects statistical anomalies using $3.5\times\text{MAD}$ (Median Absolute Deviation). Users can choose to keep raw values for auditing or winsorize (cap) them.
12. **Is customer data sent to ChatGPT or Claude?**
    No. By default, all training and summaries run locally on the server. Third-party LLM calls only happen if you deliberately supply an Anthropic API key.
13. **Can RevCast predict stock prices?**
    No. Stock markets are noisy random walks. RevCast is designed specifically for recurring monthly business revenues with seasonal cycles.
14. **Why is the 1D-CNN error high in the benchmark?**
    Dilated convolutions need larger sequence lengths to stabilize. On short 36-to-48 month series, dilated filter weights can oscillate.
15. **What is walk-forward backtesting?**
    Testing a model on past time periods it has never seen before, sliding forward one month at a time, to measure true real-world accuracy.
16. **What is PatchTST?**
    A modern time-series Transformer that cuts sequences into overlapping 3-month patches and uses self-attention across patches.
17. **How does the What-If scenario work?**
    It modifies exogenous driver channels (like promotional flags) and runs forward inference through the already-trained model in under 10 milliseconds.
18. **Can I export reports for my accountant?**
    Yes. You can download a forecast CSV or a clean ReportLab PDF executive report.
19. **How much RAM does the server need?**
    At least 1 GB of RAM is recommended to load PyTorch and statsmodels comfortably.
20. **Does it need an expensive GPU?**
    No. All models are optimized to train on a standard laptop CPU in under 20 seconds.
21. **What is P10, P50, and P90?**
    P10 is the pessimistic floor (10% probability sales are lower). P50 is the expected median. P90 is the optimistic ceiling.
22. **What is the Model X-Ray?**
    An interactive visualizer showing the exact mathematical transformations and layer activations inside the trained model.
23. **What is transfer learning?**
    Pretraining base neural network weights on thousands of diverse business series so the network starts with general knowledge before tuning to your specific file.
24. **How are passwords stored?**
    Scrambled securely using the bcrypt cryptographic hashing algorithm with randomized salt.
25. **Can I add my own models?**
    Yes. The architecture is modular: add any PyTorch module or statsmodels baseline to `backend/app/ml/models/`.

---

## 4. Things You Should NOT Claim

To maintain absolute credibility, never make these false claims:
1. **Never claim 100% accuracy:** Time-series forecasting deals with probabilities, not certainties.
2. **Never claim RevCast was built with AutoML black boxes:** It uses explicit, readable PyTorch implementations.
3. **Never claim the neural network always beats classical statistics:** Be proud that RevCast honestly reports when simple Holt-Winters wins.
4. **Never claim RevCast works on 3 months of data:** A minimum of 12 months is strictly required to detect seasonal cycles.
