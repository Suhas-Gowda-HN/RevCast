# 01 — The Big Picture

This document explains how RevCast works as a complete machine, from the moment someone visits the website to the moment they get their forecast chart.

---

## 1. The Journey from CSV to Forecast (8 Simple Steps)

Think of RevCast like a modern medical clinic for your money numbers: you hand in a health record, the lab runs tests with different tools, and the doctor hands you a clear chart and explains how they reached their conclusion.

1. **The User Arrives:**
   The user opens the website in their browser. They can click "Try Demo" to use built-in bakery or tutor numbers, or click "Upload CSV" to test their own file. A **CSV** is just a simple spreadsheet text file where numbers and dates are separated by commas.
2. **Uploading and Checking the Health of the File:**
   The file is sent to the server. RevCast checks if the dates make sense, strips out rupee or dollar symbols like `₹` and `$`, and looks for holes. If one or two months are missing, it smoothly bridges them. If an unusual spike happens, it flags it as an **outlier** (a rare abnormal number, like a sudden flood closing a shop for a week).
3. **Choosing the Columns:**
   RevCast automatically figures out which column has dates, which has sales, and which has extra information like discount promotions. The user clicks "Confirm" to proceed.
4. **Starting the Background Forecasting Job:**
   Because training neural networks takes about 10 to 30 seconds on a standard computer, RevCast does not freeze the website. It creates a **background job** (a quiet task running behind the scenes while the screen shows a progress bar moving from 0% to 100%).
5. **Testing Classical Baselines First:**
   Before turning on heavy artificial intelligence, RevCast runs two simple, time-tested formulas: **Seasonal-Naive** (which assumes this December will repeat last December) and **ETS** (an exponential smoothing formula that tracks smooth momentum and repeating calendar waves).
6. **Fine-Tuning the Deep Learning Models:**
   Next, RevCast takes 4 pre-built neural networks (**LSTM**, **GRU**, **1D-CNN**, and **Transformer**). These models were already given a head start through **transfer learning** (borrowing general business habits from thousands of past series, just like a seasoned chef starting a new recipe). It gently tunes them to the user's specific sales curve.
7. **The Rolling Backtest Competition:**
   To decide which model is truly best, RevCast plays a fair time game called **backtesting** (hiding the final months from each model, asking them to guess them, and grading how close their guesses were against reality).
8. **Drawing the Editorial Dashboard & Model X-Ray:**
   The winning model is crowned. RevCast renders the forecast with a middle guess (**P50**) and a shaded 80% safety channel (**P10** to **P90**). The user can flip on the **Model X-Ray** to see the actual calculations and memory gates inside the winner.

---

## 2. How the System Connects (Architecture Diagram)

Here is how the four main parts of RevCast talk to each other:

```
 [ USER'S BROWSER ]
 (React + Vite Frontend)
   │
   │ 1. Sends CSV / clicks button
   │ 4. Receives chart data & X-Ray numbers
   ▼
 [ FASTAPI BACKEND SERVER ] (Python)
   │
   ├──────► [ SQLITE DATABASE ] (Stores users, file paths, and forecast numbers)
   │
   ├──────► [ CLASSICAL BASELINES ] (Statsmodels: Seasonal-Naive & ETS)
   │
   └──────► [ DEEP LEARNING ENGINES ] (PyTorch on CPU)
              ├── RevIN (Instance Normalizer)
              ├── LSTM / GRU (Recurrent Memory Networks)
              ├── 1D-CNN (Dilated Convolution Blocks)
              └── Transformer (PatchTST Self-Attention)
```

In plain English:
- The **frontend** (user interface) is the screen the user clicks on. It was built with React and styled with clean lines like a financial newspaper.
- The **backend** (API server) is the kitchen. It receives requests, coordinates the math, and sends back clean JSON numbers. An **API** is a secure ordering window through which the website talks to the server.
- The **database** (SQLite) is the filing cabinet. It holds user accounts, records of uploaded files, and saved forecast results.
- The **models** are the specialized tools inside the kitchen that crunch the numbers.

---

## 3. Why Both Classical and Deep Learning?

Many software companies claim "AI solves everything" and hide when their fancy neural network makes a foolish guess. 

RevCast is intentionally built differently:
- **Small Data Reality:** A real small business might only have 24 or 36 months of sales records. That is only 24 or 36 numbers! In data science, 36 numbers is tiny.
- **The Honest Race:** A simple formula like **ETS** often beats a 10,000-parameter neural network on short series.
- **Why we show both:** If a simple baseline wins, RevCast says so right on the screen: *"A simple classical baseline beat the deep networks for your dataset. We recommend sticking with the simpler model."* If the deep **Transformer** wins because of complex seasonal interactions, it celebrates that with proof.

---

## 4. Honest Limitations of the Project

Every forecasting system has limits. Here is what RevCast cannot do:

1. **Cannot predict unexpected outside shocks:** If an unforeseen lockdown, flood, or viral internet video suddenly happens next Tuesday, no model trained on past numbers can guess it.
2. **Monthly data only:** RevCast is designed strictly for monthly totals ($H=1..12$ months). It does not forecast minute-by-minute stock prices or daily grocery sales.
3. **Needs at least 12 months:** If someone uploads only 6 months of data, RevCast cannot detect yearly seasonality (like Christmas or Diwali) and will refuse deep models.
4. **Single computer CPU design:** RevCast is built to train on a standard laptop processor (**CPU**) in under 3 minutes. It does not require expensive graphics cards (**GPUs**), but training 6 models on 500 different products at once would take several hours.
