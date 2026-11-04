# RevCast — UI, Motion & "Model X-Ray" Addendum
### Companion to `REVCAST_BUILD_SPEC.md` — for Antigravity

> **Agent instructions (read first)**
> 1. This file **extends** `REVCAST_BUILD_SPEC.md`. Where the two conflict on anything visual (frontend look, charts styling, landing page, motion), **this file wins**. All ML, API, DB, security and testing rules in the original spec still apply.
> 2. Do not use generic "AI-product" visuals. Section 2 has a **banned list**. If the result looks like a default Tailwind/shadcn SaaS template or a typical chatbot landing page, it is wrong. Redo it.
> 3. Reuse open-source components (Section 4) instead of hand-writing everything, but **check each license before copying code**, keep attribution where required, and record every borrowed piece in `docs/CREDITS.md` (name, URL, license, what was used).
> 4. Everything shown in the X-Ray (Section 7) must come from the **real trained model** for the user's series. Never fake activations, weights or loss curves. Anything purely illustrative (an animated explainer) must be labelled **"Illustration"** in the UI.
> 5. Respect `prefers-reduced-motion` everywhere (Section 6.4).
> 6. Build in the phases in Section 10. After each phase: run the app, check at 360 / 768 / 1280 px, and state what you verified.
> 7. If something is ambiguous, pick the simplest option and log it in `docs/DECISIONS.md`.

---

## 1. Design direction: "Financial Editorial"

RevCast should feel like a **well-designed financial newspaper crossed with an instrument panel**, not like an AI app. Money, time and forecasts are the heroes; the AI is just the engine, never the branding.

**Mood words:** editorial, precise, warm, confident, tactile, a little playful in motion.

### 1.1 Colour (CSS variables, define in `src/styles/tokens.css`)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#F4EFE6` | `#0F1412` | page background (warm off-white / deep ink-green) |
| `--surface` | `#FBF8F2` | `#171D1A` | cards, panels |
| `--ink` | `#16130F` | `#ECE7DC` | main text |
| `--ink-soft` | `#5B554B` | `#9A9486` | secondary text |
| `--rule` | `#D8D0C0` | `#2A322E` | hairline borders |
| `--signal` | `#E4491C` | `#FF6A3D` | the single accent (forecast line, primary buttons, highlights) |
| `--history` | `#16130F` | `#ECE7DC` | history line |
| `--band` | `rgba(228,73,28,.14)` | `rgba(255,106,61,.16)` | P10–P90 band |
| `--gain` | `#2F7D5B` | `#4CB68A` | positive change |
| `--loss` | `#B3261E` | `#F2766C` | negative change |

Rules: one accent colour only (`--signal`). Charts use ink + signal + 2 muted supporting tones. Never use purple/indigo/blue-to-violet gradients. Contrast must pass WCAG AA in both themes. Model colours in compare charts must also differ by **line style/marker**, not colour alone.

### 1.2 Typography (self-host via `@fontsource`, no Google CDN calls at runtime)
- **Display / headlines:** *Fraunces* (variable, use the "soft/wonk" axes sparingly) or *Instrument Serif*.
- **Body / UI:** *Hanken Grotesk* or *Familjen Grotesk*. (Not Inter, Roboto, Arial, system-default look.)
- **Numbers, axes, tables, code:** *JetBrains Mono* or *Geist Mono* with `font-variant-numeric: tabular-nums`.
- Big numbers (KPIs) in the display serif. Labels in small caps mono, letter-spaced.

### 1.3 Shape, texture, layout
- Cards: **1px hairline border, 2–4px radius, no drop shadows, no glassmorphism blur.**
- Subtle paper grain overlay (SVG noise, 3–4% opacity) on the page background.
- Layout is **grid-and-rules**: thin horizontal rules between sections, numbered section labels (`01 — Forecast`), asymmetric columns, generous whitespace. Avoid the "three identical rounded cards in a row" pattern.
- Charts are drawn **editorial style**: hairline gridlines, direct labels on lines instead of legends where possible, annotations ("Diwali spike", "Forecast starts") with thin leader lines.
- Icons: **Lucide**, stroke 1.5, used sparingly. No sparkles, stars, magic-wand or robot icons anywhere.

---

## 2. Banned list (reject the build if any of these appear)

- Purple/indigo/blue gradient backgrounds, gradient text, glowing orbs, aurora blobs.
- Glassmorphism cards with backdrop blur.
- ✨ sparkle icons, "AI-powered", "Powered by AI", "Magic", "Copilot", robot imagery, chat-bubble hero mockups.
- Inter / Roboto / system-ui as the main look; centered hero with gradient headline + two pill buttons + floating dashboard screenshot.
- Uniform bento grid of identical rounded-2xl cards with emoji or icon-in-a-circle.
- Fake testimonials, fake logos, fake user counts, fake metrics (violates the original spec's "never fabricate" rule).
- Stock illustrations of people at laptops.

Copy tone: plain, specific, money-first. Say **"Know next month's revenue before it arrives."** not "Supercharge your finances with AI". Call the LLM text "Plain-English summary", not "AI insight".

---

## 3. Responsive rules

- Mobile-first. Breakpoints: `360 (base)`, `640`, `768`, `1024`, `1280`, `1536`.
- Fluid type with `clamp()` (hero headline: `clamp(2.4rem, 7vw, 6.5rem)`).
- Navigation: top bar on desktop; bottom tab bar + slide-over menu on mobile.
- Dashboard grid: 1 column (<768), 2 columns (768–1279), 12-column editorial grid (≥1280). Hero chart always full width.
- Wide charts and tables scroll inside their own container; the page body never scrolls sideways.
- Touch targets ≥ 44 px. Charts support tap-to-inspect on touch (no hover-only info).
- Heavy visuals (heatmap, X-Ray) degrade gracefully on mobile: simplified layout, same data, fewer simultaneous animations.
- Test at 360, 390, 768, 1024, 1440 px. No horizontal scroll, no overlapping text, no clipped charts.

---

## 4. Open-source building blocks (use these; don't rebuild)

> URLs below are the projects' main sites/repos as known at time of writing. **Agent: open each, confirm it still exists and confirm the license, before copying anything. If a link is dead or the license doesn't allow reuse, pick the nearest alternative and log it in `docs/DECISIONS.md`.**

### 4.1 Foundation
| Need | Use | Where |
|---|---|---|
| Accessible UI primitives (dialogs, tabs, tooltips, sheets, select) | **shadcn/ui** + Radix (restyle fully with our tokens; do not ship default look) | https://ui.shadcn.com |
| Animation (React) | **Motion** (formerly Framer Motion) | https://motion.dev |
| Scroll-driven timelines | **GSAP + ScrollTrigger** (now free to use) | https://gsap.com |
| Smooth scrolling | **Lenis** | https://lenis.darkroom.engineering |
| Icons | **Lucide** | https://lucide.dev |
| Fonts | **Fontsource** | https://fontsource.org |
| Custom charts (heatmap, attention matrix, X-Ray visuals) | **D3** (scales/shapes only) rendered by React in SVG/Canvas | https://d3js.org |
| Standard charts | **Recharts** (already in original spec), heavily restyled | https://recharts.org |

### 4.2 Landing-page and motion component sources (free / open source; pick pieces, restyle to our tokens)
| Source | Good for | Where |
|---|---|---|
| **React Bits** | text animations, number counters, scroll-reveal, marquee, cursor effects | https://reactbits.dev |
| **Magic UI** | marquee, number ticker, animated beams, bento variants, dock | https://magicui.design |
| **Aceternity UI** | scroll-linked sections, sticky-scroll reveal, tracing beam, text reveal | https://ui.aceternity.com |
| **Cult UI** | extra shadcn-style animated components | https://www.cult-ui.com |
| **HyperUI** | plain Tailwind marketing/app blocks (layout skeletons) | https://www.hyperui.dev |
| **Tremor (Raw)** | dashboard blocks and KPI/table patterns | https://tremor.so |

Rule: components from these libraries are **starting points**. Replace their colours, radii, fonts and shadows with our tokens (Section 1) so the result does not look like their demo sites.

### 4.3 Neural-network explainer references (for **study and inspiration**; re-implement the idea with our own data)
| Project | Idea to borrow | Where |
|---|---|---|
| **TensorFlow Playground** (Apache-2.0) | live network with weights/activations visible, play/pause training | https://github.com/tensorflow/playground |
| **Transformer Explainer** (Georgia Tech Polo Club, open source) | step-by-step attention walkthrough, interactive | https://github.com/poloclub/transformer-explainer |
| **CNN Explainer** (Polo Club, open source) | layer-by-layer convolution visualisation | https://github.com/poloclub/cnn-explainer |
| **Distill.pub articles** (e.g. "Understanding LSTM Networks" by C. Olah is a separate blog; check Distill for interactive pieces) | visual language for explaining ML | https://distill.pub |

Do not copy their code wholesale; do not copy their text. Re-build using our PyTorch outputs + D3/Motion, and credit them in `docs/CREDITS.md` and the in-app "About the X-Ray" panel.

---

## 5. Landing page (motion-first)

**Route `/`.** Smooth scroll via Lenis. One continuous story that scrolls from *past → present → future*. Every section below has a defined motion; keep total JS for the landing page lazy-loaded and under **250 KB gzipped** (excluding fonts).

| # | Section | Content | Motion |
|---|---|---|---|
| 0 | **Top bar** | wordmark "RevCast" (serif), links: How it works, Demo, X-Ray, Sign in; theme toggle | shrinks and gains a hairline border on scroll |
| 1 | **Hero** | Headline: "Know next month's revenue before it arrives." Sub: one sentence about uploading a CSV. Buttons: **Try a demo**, **Upload your CSV**. Behind/beside the text: a large **live-drawn forecast chart** | on load, the history line draws itself left-to-right (stroke-dashoffset, ~1.6 s), then the P10–P90 band "unfolds" from the last point and the forecast line extends in `--signal`. Headline words reveal with a staggered mask-slide. A subtle cursor-follow crosshair reads off values on the chart. Chart uses the **real demo dataset** and real forecast, not a mock. |
| 2 | **Ticker strip** | marquee of real demo numbers ("Cafe · Next month ₹5.42 L · sMAPE 6.1%") pulled from stored benchmark results | continuous slow marquee, pauses on hover |
| 3 | **Three people, three files** | the three personas (tutor, cafe owner, enterprise analyst) as a **sticky-scroll** section: left side text stays, right side swaps the chart for each persona | scroll-linked crossfade between charts, numbers count up |
| 4 | **How it works** | 4 steps: Upload → Clean → Forecast → Understand. Horizontal pinned scroll on desktop, vertical stack on mobile | GSAP ScrollTrigger pin; a CSV table visually "melts" into a line chart between step 1 and 3 |
| 5 | **The honest part** | short section: "Short history? We borrow patterns from thousands of other businesses, then tune to yours. If a simple model does better, we tell you." Shows a real leaderboard from a demo dataset | bars grow in on scroll; the baseline bar is highlighted |
| 6 | **See inside the model** (X-Ray teaser) | a small live version of the X-Ray (Section 7) with a toggle; CTA "Open the X-Ray" | when toggled, the chart slides left and the network panel slides in (same mechanism as the app) |
| 7 | **Privacy** | 3 plain lines: your data stays yours, delete anytime, nothing sent to an LLM unless you opt in | text underline draws on reveal |
| 8 | **Final CTA + footer** | giant serif "Try it with your numbers." + demo buttons | words rise one by one; button has a magnetic hover (desktop only) |

Landing-page extras: view-transition (or Motion `layoutId`) animation when navigating from landing → workspace so the hero chart "flies" into the dashboard's hero chart.

---

## 6. App pages and motion language

### 6.1 Pages (same routes as original spec; restyled)
Auth · Datasets · Upload wizard · Forecast workspace · Compare models · Scenario · Insights · Export · **(new) Model X-Ray** (Section 7, also reachable as a side panel from the workspace).

### 6.2 Page-level design
- **Datasets:** a ledger-style table (rules, mono numbers), each row has a tiny sparkline. Empty state shows a drawn illustration made of simple line chart strokes, not stock art.
- **Upload wizard:** drop zone is a dashed "paper" rectangle; on drop, the file name and rows animate into a table preview. Column-mapping uses clickable column headers (click a header, pick "Date", "Revenue", "Driver"). The quality report is a **checklist with ticks that animate in one by one**, each issue links to the affected rows.
- **Forecast workspace:** follows the 12-item list in the original spec §9, laid out on the 12-column editorial grid. Each chart sits in a figure with a numbered caption (`Fig. 3 — Seasonality`) and a one-line plain-English "what this shows".
- **Compare models:** horizontal "race" bars for sMAPE; replay button animates the backtest folds one by one.
- **Scenario:** sliders/steppers for each driver; the alternate forecast line morphs smoothly (spring) as inputs change; delta in total revenue shown as a large number that ticks.
- **Insights:** the plain-English summary typeset like a newspaper column with a drop cap; warnings as margin notes.

### 6.3 Motion principles
- Motion explains something (time passing, a value changing, a layer processing). No decorative loops that run forever except the ticker strip.
- Durations: micro 120–200 ms, standard 300–450 ms, hero/scroll 800–1600 ms. Easing: `cubic-bezier(0.22, 1, 0.36, 1)` for entrances, springs (stiffness ~120, damping ~20) for interactive drags.
- Charts animate on first view only (IntersectionObserver), not on every re-render.
- Number changes use tick/odometer animation with tabular numerals so the layout never jumps.
- Skeleton loaders match the final layout (no spinners alone). Long jobs show a real **progress bar with stage names** ("Cleaning → Fine-tuning LSTM → Backtesting…") from the job API.

### 6.4 Accessibility and performance
- `prefers-reduced-motion: reduce` → disable Lenis, parallax, marquee, scroll-pinning, and long chart draws; replace with instant or simple fades. Provide a visible **"Reduce motion"** toggle in settings too.
- Keyboard: every interactive chart element reachable; focus rings use `--signal`. Charts have text alternatives (a hidden `<table>` of the data).
- Animate only `transform` and `opacity` where possible. Lighthouse targets on landing (mobile): Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95.
- Lazy-load GSAP/ScrollTrigger and the X-Ray bundle (`React.lazy`).

---

## 7. Model X-Ray (deep learning visualiser)

### 7.1 What it is
A **toggle** ("X-Ray: Off / On") available on the landing teaser and on the Forecast workspace. When switched **On**, the main chart slides to the left ~55% of the screen and a **Model X-Ray panel** opens beside it (stacked below on mobile, with a segmented tab control). It shows, step by step and with **real numbers from the model that produced the forecast**, how the deep model went from the user's history to the prediction, and explains each concept in plain language.

Two explanation levels (switch at the top of the panel, remembered per user):
- **Simple** — analogies, no maths, short sentences.
- **Engineer** — tensor shapes, equations, hyperparameters, links to `docs/ML_NOTES.md`.

### 7.2 Layout and interaction
- The panel is a vertical **story with 7 stations** (Section 7.3). A pinned stepper on the side shows progress; clicking a station scrolls and highlights it. Play / Pause / Step buttons run an **auto-tour** that animates data flowing from left chart → through stations → back as the forecast.
- **Linked highlighting:** hovering a month in the main chart highlights the input window cells in station 2 that the model used for it; hovering a forecast month highlights its output node in station 6.
- Every station has: a title, a one-line "what is happening", the visual, and a **"Why it matters"** expandable note.
- A glossary drawer: every term (RevIN, LSTM gate, attention, quantile, pinball loss, overfitting, transfer learning…) has a short definition; terms in the text are dotted-underlined and open the glossary on tap/hover.
- Footer badge on every visual: **"Real values from your model"** (green tick) or **"Illustration"** (grey). Never mix them silently.

### 7.3 The seven stations

**Station 1 — Your data becomes a window.**
Show the last `L` months as bars. A sliding frame (the look-back window) moves across history, and the "answer" months to its right are highlighted. Explains windowing, look-back, horizon, why a short history still gives many training samples. *Real data.*

**Station 2 — Make it fair (RevIN + calendar signals).**
Before/after view: raw rupee values on the left, normalised values (mean 0, std 1) on the right with the mean/std shown. Alongside, the `sin/cos` month signals drawn as a small circle clock. Explains why one model can serve ₹30k tutors and ₹5 lakh cafes. *Real data.*

**Station 3 — Inside the network (architecture-specific, real activations).**
The selected model's internals, rendered with D3/SVG, switchable between the models that were trained:
- **LSTM / GRU:** the unrolled sequence of `L` time steps; per step show the gate activations (forget / input / output for LSTM; reset / update for GRU) as small bars/colour cells, and the hidden-state vector as a heat strip. Explains memory: what is kept, forgotten, added.
- **1D-CNN (TCN):** dilated causal convolutions drawn as the "fan" of connections with dilations 1,2,4, with the **receptive field** highlighted for a chosen output; show a few learned filters and their feature maps.
- **Transformer (PatchTST-lite):** the series cut into patches, each patch becoming a token; **attention heatmap** (head selector) showing which past patches matter for the forecast; positional encoding as stripes. 
Each has a hover tooltip showing the actual number. *Real data via forward hooks (Section 7.5).*

**Station 4 — Three answers at once (quantile heads).**
Show the final layer producing P10, P50, P90 for each of the H months as three bars per month that grow into the forecast band. Explains why we forecast a range, not one number, and what "80% interval" means; shows the **coverage** measured in the backtest. *Real data.*

**Station 5 — How it learns (loss and pinball loss).**
Interactive pinball-loss explainer: drag a "prediction" marker vs an "actual" marker and see the penalty change differently for under- vs over-prediction at τ = 0.1 / 0.5 / 0.9 (computed live in the browser from the same formula as `losses.py`). Next to it: the **real training curve** (train vs validation loss) with early-stopping epoch marked. *Mixed: the interactive formula is labelled "Illustration"; the curve is "Real".*

**Station 6 — Training replay.**
A scrubber/timeline over epochs. As the user drags (or presses play), the **forecast on a small chart morphs** from the first epoch's rough guess to the final one, with the loss value ticking alongside. Needs per-epoch prediction snapshots (Section 7.5). Overfitting is shown by a second marker where validation loss starts rising (if it did). *Real data.*

**Station 7 — Borrowed experience (transfer learning) and the honest scoreboard.**
Two-phase diagram: "Pretrained on thousands of business series" → "Tuned to your series". Show the **before/after fine-tuning forecast error** on the user's backtest (real numbers, from running zero-shot vs fine-tuned), then the leaderboard including baselines. If a baseline wins, the station says so in plain words. *Real data.*

### 7.4 Tiny "play with it" extras (optional, if time)
- **Window-size slider** (L = 6…24): recomputes inference only and redraws station 1–4 outputs.
- **"Hide a month" mask:** click an input month to zero it out and watch the forecast change (this reuses the permutation-importance code path).

### 7.5 Backend additions required for the X-Ray (extends original spec §6–§8)

1. **Forward-hook collector** `backend/app/ml/xray.py`
   - `collect_activations(model, window_tensor) -> dict` using PyTorch `register_forward_hook`. For LSTM/GRU, run a manual unrolled pass of the trained cell weights to expose per-step gates (must reproduce the model's own output within `1e-5`, add a test).
   - For the Transformer, return per-head attention weights `[heads, tokens, tokens]`.
   - For the CNN, return per-layer feature maps and filter kernels.
   - Round floats to 4 decimals; cap payload (downsample/aggregate) to **< 300 KB** per response.
2. **Training snapshots**: in `train.py`, every epoch store (a) train/val loss (already required), (b) the P10/P50/P90 forecast of the **last backtest window** (and a fixed reference window), saved into `loss_curves_json` → rename to `training_trace_json` with shape `{epochs:[{epoch, train_loss, val_loss, lr, snapshot:{p10[],p50[],p90[]}}], best_epoch}`.
3. **Zero-shot vs fine-tuned comparison**: during fine-tune, also record the backtest sMAPE of the pretrained model *before* fine-tuning, store as `transfer_json`.
4. **New DB columns** on `forecasts`: `xray_json`, `training_trace_json`, `transfer_json` (nullable).
5. **New endpoints**
   | Method | Path | Purpose |
   |---|---|---|
   | GET | `/forecasts/{id}/xray?model=lstm&window=last` | stations 1–4 payload for one model |
   | GET | `/forecasts/{id}/training-trace?model=lstm` | station 5–6 payload |
   | GET | `/forecasts/{id}/transfer` | station 7 payload |
   | GET | `/glossary` | term → {simple, engineer} definitions (static JSON file, versioned) |
6. **Compute budget:** X-Ray data is generated during the forecast job (not on request) and adds at most **+20 s** to the 3-minute target in the original spec §12. If skipped for speed, the toggle shows "X-Ray not available for this run" rather than fake data.
7. **Tests:** (a) unrolled LSTM/GRU reproduces model output; (b) attention rows sum to 1; (c) payload size cap; (d) snapshots length equals number of epochs run; (e) glossary covers every term used in the UI (script checks).

### 7.6 Frontend structure for the X-Ray
```
frontend/src/features/xray/
├── XRayToggle.tsx            # the switch + slide-over layout logic (shared by landing & workspace)
├── XRayPanel.tsx             # story container, stepper, Simple/Engineer switch
├── stations/
│   ├── S1Window.tsx   S2Normalise.tsx   S3Internals.tsx
│   ├── S4Quantiles.tsx  S5Loss.tsx   S6Replay.tsx   S7Transfer.tsx
├── internals/
│   ├── LstmGates.tsx   GruGates.tsx   DilatedConv.tsx   AttentionHeatmap.tsx
├── Glossary.tsx   Term.tsx   DataBadge.tsx   # "Real values" / "Illustration"
└── useXRay.ts                # TanStack Query hooks
```
Landing teaser uses the **same components** pointed at a pre-computed demo result file shipped in `frontend/public/demo-xray.json` (generated by `python -m app.ml.run_benchmarks`, never hand-written).

---

## 8. Components to build (design-system layer)

`Figure` (numbered chart wrapper + caption + data-table fallback) · `Stat` (big serif number + mono label + delta) · `Ledger` (rule-based table) · `Rule` (section divider with number) · `Marginalia` (side warnings/notes) · `TickerStrip` · `DrawLine` (animated SVG path) · `Odometer` · `Term` (glossary term) · `DataBadge` · `Stepper` · `MagneticButton` · `ThemeToggle` · `MotionToggle`.

All styled only from tokens in Section 1. Document in a `/design` route (dev-only) that shows every component in light and dark.

---

## 9. Acceptance criteria (visual/motion)

1. Landing page: all 9 sections present, hero line animation plays with real demo data, ticker shows real benchmark numbers, no item from the banned list (Section 2).
2. Light and dark themes both polished; contrast AA.
3. Works at 360 / 768 / 1280 px with no horizontal scroll; X-Ray panel stacks below the chart on mobile.
4. Reduced-motion mode removes all non-essential animation and the app is fully usable.
5. X-Ray toggle opens beside the chart; all 7 stations render real data for each of the three demo datasets and for each model that was trained; badges correctly say "Real values" or "Illustration".
6. Hover-linking between the main chart and X-Ray works on desktop; tap-linking works on mobile.
7. Simple and Engineer modes both complete; every term in the UI has a glossary entry.
8. Lighthouse (mobile, landing): Perf ≥ 85, A11y ≥ 95.
9. `docs/CREDITS.md` lists every borrowed component/inspiration with URL and license.
10. A first-time visitor can understand what RevCast does within 10 seconds of the hero loading, without reading any AI jargon.

---

## 10. Build phases for this addendum (slot into original §13)

| Phase | When | Work | Accept |
|---|---|---|---|
| **UI-0** | with original Phase 1 | tokens, fonts, theme toggle, app shell, `/design` route, Figure/Stat/Ledger/Rule | `/design` shows all primitives in both themes |
| **UI-1** | with original Phase 2 | restyle upload wizard, datasets ledger, empty states | wizard works at 360 px |
| **UI-2** | after original Phase 6 | restyle all dashboard visuals, numbered Figures, captions, skeletons | 12 visuals match design language |
| **XR-1** | after original Phase 5 | backend: `xray.py`, training snapshots, transfer comparison, endpoints, tests | all 7.5 tests pass |
| **XR-2** | after XR-1 | frontend X-Ray panel, stations 1, 2, 4, 5, glossary, toggle layout | toggle works in workspace |
| **XR-3** | after XR-2 | stations 3, 6, 7, linked highlighting, Simple/Engineer modes | all four architectures viewable |
| **UI-3** | after original Phase 8 | landing page with motion, view transition into workspace, X-Ray teaser, reduced-motion pass, Lighthouse pass | Section 9 all ticked |

---

## 11. Notes for the human owner (delete before giving to the agent if you wish)

- **Things you may want to decide/correct:** the accent colour (`--signal`), the fonts, the landing headline text, whether the X-Ray should ship in MVP or after.
- **Honesty point:** the X-Ray is only as good as the models behind it. It explains *how the model computes*, which is not the same as proving the forecast is correct. The "Real values / Illustration" badges and the backtest leaderboard exist so users aren't misled.
- Open-source links in Section 4 should be re-checked by the agent (or you) before use, since sites and licenses change.
