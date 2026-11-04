# 08 — Run, Test, and Deploy

This document explains how to run RevCast on your laptop from scratch, how to test it, and how to deploy it live on the internet affordably.

---

## 1. Running on Your Laptop from Zero

### Step 1: Check Your Tools
Open your terminal and check that Python and Node.js are installed:
```bash
python3 --version   # Should say Python 3.11, 3.12, or 3.13
node --version      # Should say v18, v20, or v22
```

### Step 2: Open the Project Directory
```bash
cd /Users/suhasgowda/Revenue_prediction_project
```

### Step 3: Start the Backend Server (Terminal Tab 1)
```bash
PYTHONPATH=backend .venv/bin/uvicorn app.main:app --reload --port 8000
```
**What you will see:**
```
INFO:     Started server process [8987]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
```
*Leave this terminal window open.*

### Step 4: Start the Frontend App (Terminal Tab 2)
Press `Cmd + T` to open a new terminal tab:
```bash
cd /Users/suhasgowda/Revenue_prediction_project/frontend
npm run dev
```
**What you will see:**
```
  VITE v5.4.21  ready in 180 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Step 5: Open Your Browser
Go to **`http://localhost:5173`**. You are live!

---

## 2. Running Tests (What Pass/Fail Means)

RevCast has automated tests in `backend/tests/` to guarantee that the machine learning math, API security, and X-Ray activations work without errors:

```bash
PYTHONPATH=backend .venv/bin/pytest backend/tests/
```
**What you should see:**
```
======================== 15 passed in 1.85s ========================
```

- **If all 15 pass (Green):** Everything is healthy. RevIN math is round-tripping, Pinball Loss is calculating, and API routes are secure.
- **If a test fails (Red):** The terminal will print the exact file name and line number that failed. Usually, this means a recent code change altered an expected JSON key or number shape.

To test the frontend build:
```bash
cd frontend && npm run build
```
If it prints `✓ built in ...s`, all TypeScript types and HTML files compiled cleanly.

---

## 3. Beginner-Friendly Deployment Guide (Hosting on the Web)

You do not need an expensive cloud setup. Here is the cheapest, most sensible way to host RevCast:

```
 [ USERS ON THE WEB ]
          │
          ├──────────────────────────┐
          ▼                          ▼
 [ FRONTEND: VERCEL / CLOUDFLARE ]   [ BACKEND: RENDER / RAILWAY ]
 (Free / $0 per month)              ($5 - $7 per month)
 - Static HTML & JS bundle           - Python 3.11 with PyTorch CPU
 - Fast global CDN delivery          - 1GB to 2GB RAM container
                                     - Persistent disk for SQLite & uploads
```

### Option A: The Simple Two-Box Setup (Recommended: ~$7/month)

1. **Frontend on Vercel or Cloudflare Pages (Free, $0/mo):**
   - Push your code to GitHub.
   - Connect the `frontend/` folder to Vercel or Cloudflare Pages.
   - Set the build command to `npm run build` and output directory to `dist`.
   - Add a rewrite rule so `/api/*` points to your backend URL.
2. **Backend on Render or Railway ($5 to $7/mo):**
   - Connect your GitHub repo to a new Web Service on Render or Railway.
   - Select Docker environment (using `backend/Dockerfile`) or Python native.
   - Choose a machine with **at least 1 GB of RAM** (PyTorch needs ~350 MB to load model tensors safely).

### What Parts are Heavy?
- **PyTorch CPU Wheel:** About 200 MB on disk.
- **Training CPU Load:** During the 15 seconds when 4 deep models are fine-tuning, the CPU will jump to 90% usage. A single shared CPU core handles this easily for individual users.

### Environment Variables to Configure in Production
Create these in your host dashboard:
- `SECRET_KEY`: Set to a long, random secret password string for encrypting login badges.
- `DATABASE_URL`: `sqlite:///./revcast.db` (or a PostgreSQL connection string if scaling up).
- `ALLOWED_ORIGINS`: Set to your frontend domain (e.g. `https://my-revcast.vercel.app`) to restrict **CORS** (cross-origin resource sharing).
- `ANTHROPIC_API_KEY`: (Optional) Only if you want live Claude-generated editorial summaries.

---

## 4. Pre-Launch Checklist

Before sharing RevCast with real customers:
- [ ] **Change the Secret Key:** Never ship the default development secret key in production.
- [ ] **Upload Size Limit:** Ensure your reverse proxy (Nginx or Cloudflare) enforces the 5 MB file size cap.
- [ ] **Persistent Disk:** If using SQLite on Render or Railway, attach a persistent volume to the container so database records and uploaded CSVs are not erased when the server restarts.
- [ ] **HTTPS / SSL:** Always serve through HTTPS (automated by Vercel and Cloudflare) so customer revenue numbers are encrypted in transit.

---

## 5. Known Problems & Things That May Break

1. **Free Tier Sleep (Cold Starts):** If you host on a free tier that sleeps after 15 minutes of inactivity, the first user click will take 30–50 seconds to wake up Python. A paid $5/month instance avoids this.
2. **Out of Memory (OOM) on Huge Files:** If a user tries to upload a massive file with 1,000 different store locations, the server could run out of memory. RevCast addresses this with an upload file size cap of 5 MB and single-series framing.
3. **Daily or Hourly Data:** RevCast expects monthly intervals. If someone uploads daily sales, `backend/app/services/cleaning.py` aggregates rows by summing them into month buckets.
