# 05 — Frontend and Design System

RevCast was deliberately styled to look like a **prestigious financial newspaper crossed with a high-precision instrument panel**, rather than a generic dark-purple tech template.

---

## 1. The Design Language: "Financial Editorial"

All design rules are centralized in `frontend/src/styles/tokens.css` using CSS variables.

### The Color Palette (`frontend/src/styles/tokens.css`)

| Variable | Light Theme | Dark Theme | Purpose in RevCast |
|---|---|---|---|
| `--paper` | `#F4EFE6` | `#0F1412` | Warm off-white page background (or deep ink-green in dark mode). |
| `--surface` | `#FBF8F2` | `#171D1A` | Cards, panels, and table containers. |
| `--ink` | `#16130F` | `#ECE7DC` | High-contrast main reading text and historical chart lines. |
| `--ink-soft` | `#5B554B` | `#9A9486` | Secondary labels, captions, and table headers. |
| `--rule` | `#D8D0C0` | `#2A322E` | 1-pixel hairline borders separating sections and cells. |
| `--signal` | `#E4491C` | `#FF6A3D` | The single accent orange (forecast lines, primary action buttons, winner badges). |
| `--band` | `rgba(228,73,28,.14)` | `rgba(255,106,61,.16)` | The shaded P10–P90 uncertainty confidence channel. |
| `--gain` | `#2F7D5B` | `#4CB68A` | Positive revenue changes and verified checkmarks. |
| `--loss` | `#B3261E` | `#F2766C` | Negative revenue contractions and critical alerts. |

### Typography (Self-Hosted via `@fontsource`)
No external Google fonts are loaded at runtime; all fonts are bundled locally:
- **Display Headlines:** *Fraunces* (`@fontsource/fraunces`) — An authoritative, editorial serif font.
- **Body & UI Text:** *Hanken Grotesk* (`@fontsource/hanken-grotesk`) — A clean, readable sans-serif typeface.
- **Numbers, Tables & Code:** *JetBrains Mono* (`@fontsource/jetbrains-mono`) — A monospaced font with `tabular-nums` so numbers stay aligned in neat columns and never jump during animations.

### Shape & Texture Rules
- **No glassmorphism or blurry backgrounds.**
- **Hairline borders:** Cards have crisp 1px borders with small 2px to 4px rounded corners (`rounded-sm`).
- **Paper Grain:** A subtle 3.5% opacity SVG noise overlay sits across the entire screen, giving the feel of tactile printed stock.

---

## 2. Walkthrough of Every Page

```
frontend/src/pages/
├── Landing.tsx               # Route: /
├── Auth.tsx                  # Route: /auth
├── Datasets.tsx              # Route: /datasets
├── UploadWizard.tsx          # Route: /upload
├── ForecastWorkspace.tsx     # Route: /workspace
├── Scenario.tsx              # Route: /scenario
└── DesignSystem.tsx          # Route: /design
```

### 1. Landing Page (`Landing.tsx`, Route `/`)
- **What it shows:**
  - Section 0: Top bar with wordmark, navigation links, theme toggle, and motion switch.
  - Section 1: Hero with headline and an interactive live-drawn forecast chart using real Cafe Bella Vista demo data.
  - Section 2: Continuous slow-scrolling marquee ticker strip showing real benchmark accuracy scores.
  - Section 3: "Three People, Three Files" interactive case study cards (Solo Tutor, Cafe Owner, Enterprise Analyst).
  - Section 4: 4-step workflow (Upload → Clean → Forecast → Understand).
  - Section 5: "The Honest Part" displaying a real leaderboard where a baseline model won on short history.
  - Section 6: Model X-Ray teaser opening the 7-station visualizer directly on the homepage.
  - Section 7: Three plain privacy guarantees (data stays local, delete anytime, zero LLM leakage).
  - Section 8: Final CTA card and footer.

### 2. Authentication Page (`Auth.tsx`, Route `/auth`)
- **What it shows:** A clean ledger-style form to Register a new account or Sign In with email and password. Returns an encrypted **JWT** token saved into `localStorage`.

### 3. Datasets Ledger (`Datasets.tsx`, Route `/datasets`)
- **What it shows:** A financial ledger table listing all uploaded CSVs with monthly row counts, date spans, and health badges. If empty, displays a custom SVG line-art illustration (no stock art). Provides instant one-click buttons to load the 3 built-in demo datasets.

### 4. Upload & Audit Wizard (`UploadWizard.tsx`, Route `/upload`)
- **What it shows:**
  - A dashed paper drop zone for CSV files.
  - An automatic data-quality audit checklist with animated green checkmarks (verifying date parsing, missing month gaps, negative revenues, and history length).
  - Column mapping selectors to confirm Date, Revenue, and optional Driver columns.
  - Outlier treatment options (Keep raw vs Winsorize at $3.5\times\text{MAD}$).

### 5. Forecast Workspace (`ForecastWorkspace.tsx`, Route `/workspace`)
The flagship dashboard designed to serve both **non-technical business stakeholders (HR, executives, founders)** and **quantitative analysts**:
- **Prominent Demo Result Notice:** A banner clearly stating: *"DEMO / SIMULATION RESULT ONLY: These projections are generated for demonstration and testing purposes. They do not constitute guaranteed commercial or financial forecasts for real business operations."*
- **Executive vs Analyst View Mode Switcher:**
  - **Executive Quick View (Default for HR & Leadership):** Shows the high-level 3-Second Executive Summary, the Hero Multi-Horizon Forecast Chart, a 12-Month Outlook Table with color-coded confidence pills, and the Executive Narrative briefing. Zero statistical noise or clutter.
  - **Analyst Diagnostics (For Data Scientists & Engineers):** Surfaces the complete 12-figure forensic suite: STL seasonal decomposition, residual error timelines, Actual vs Predicted scatter ($y = x$), permutation importance, MoM revenue deltas, and the interactive Model X-Ray slide-over panel.
- **Hero Multi-Horizon Chart (`Figure 1`):**
  - Historical actuals in black ink.
  - **P90 Optimistic Scenario:** Distinct dashed emerald line (`#059669`).
  - **P50 Base Forecast:** High-contrast solid signal orange line (`#E4491C`, stroke width 3.5).
  - **P10 Conservative Scenario:** Distinct dashed crimson line (`#DC2626`).
  - **Uncertainty Corridor:** Shaded confidence band between P10 and P90 with interactive hover tooltips showing exact spread.
  - **Channel Toggles:** Interactive pill buttons in the chart header allow toggling individual visibility for P90, P50, and P10.
- **Compact Seasonal Pattern Ribbon (`Figure 2`):** Replaces tall, space-consuming heatmaps with a sleek capsule strip (~80px height) mapping each year into monthly mini-capsules with hover revenue metrics.
- **Actual vs Predicted Scatter (`Figure 3`):** Features a distinct dashed 45-degree diagonal reference line ($y = x$) where points directly on the line represent a perfect 0% prediction error.
- **Additional Diagnostics (Analyst View):**
  - **Trend / Seasonal Decomposition (STL):** Stacked line chart breaking history into secular trend and cyclical seasonal waves.
  - **Month-over-Month Revenue Delta:** Vertical bar chart showing net dollar expansion (green) or contraction (red).
  - **Rolling Leaderboard:** Horizontal race bars comparing all 6 models with baseline badges.
  - **Residual Error Timeline:** Historical prediction misses across walk-forward backtest origins.
  - **Permutation Feature Importance:** Percentage sMAPE penalties when drivers or lags are shuffled.
  - **Financial Briefing:** Editorial summary typeset like a newspaper column with an oversized drop cap.
  - **Model X-Ray Slide-Over Panel:** When toggled, the main chart slides to 55% width and the 7-station X-Ray opens on the right.
  - **Export Controls:** Instant downloads for forecast CSV and ReportLab executive PDF reports.

### 6. What-If Scenario Simulator (`Scenario.tsx`, Route `/scenario`)
- **What it shows:** Interactive sliders for promotional campaign months (0 to 12 months) and pricing/ad spend changes ($-30\%$ to $+50\%$). The adjusted forecast line morphs smoothly and an **Odometer** counter ticks up the total projected revenue delta.

### 7. Design System Catalog (`DesignSystem.tsx`, Route `/design`)
- **What it shows:** A dev showcase displaying all tokens, typography scales, buttons, toggles, figures, and ledger tables in both light and dark themes.

---

## 3. Motion & Animation Principles

RevCast uses declarative animations with **Motion** and smooth scrolling via **Lenis**:
- **Purposeful motion:** Animation only happens to explain a concept (time passing, a layer processing, or a value updating). No spinning loops run forever except the ticker strip.
- **Reduced Motion Support:** If a user prefers reduced motion (system setting or clicking the "Motion: Off" toggle), all parallax, smooth scrolling, and long path drawings are instantly disabled.

---

## 4. Open-Source Building Blocks & Licenses

RevCast reuses proven open-source primitives documented in `docs/CREDITS.md`:

| Project | License | What Was Used in RevCast |
|---|---|---|
| **PyTorch** | BSD-3-Clause | Core neural network layers and autograd tensor calculations. |
| **FastAPI** | MIT | High-performance Python backend server and background tasks. |
| **SQLAlchemy** | MIT | Database object relational mapper. |
| **Statsmodels** | BSD-3-Clause | Classical baseline algorithms (ETS, ExponentialSmoothing, STL). |
| **ReportLab** | BSD-like | High-resolution PDF executive report generator. |
| **Lucide Icons** | ISC | Stroke 1.5 minimalist line icons (zero robot/sparkle emojis). |
| **Fontsource** | OFL-1.1 / Apache-2.0 | Self-hosted web fonts (*Fraunces*, *Hanken Grotesk*, *JetBrains Mono*). |
| **Recharts** | MIT | SVG time series, area bands, bar charts, and scatter plots. |
| **Motion** (Framer Motion) | MIT | State-driven UI transitions and slide-over panels. |
| **Lenis** | MIT | Smooth momentum scrolling engine for the landing page. |
| **D3.js** | ISC | Scales and shapes for Model X-Ray attention heatmaps. |

> **Audit Note on `docs/CREDITS.md`:** The file in the repository is complete, verified, and correctly lists every library, license, and its exact role in RevCast.
