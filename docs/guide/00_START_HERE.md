# 00 — Start Here

Welcome to RevCast! You own this project. Even if you have never written a line of code or studied mathematics, this guide will help you understand every single piece, explain it with confidence, and make changes whenever you want.

---

## 1. What RevCast Is (in 5 lines, for a 10-year-old)

1. Imagine a bakery owner wondering how much pocket money she will make next month so she knows how much flour to buy.
2. She gives RevCast a list of what her shop earned every month for the last two years.
3. RevCast tests several math formulas and computer brains to find which one spots her shop's pattern best.
4. It draws a clear chart predicting her next 12 months with a safety range: a low guess, a normal guess, and a high guess.
5. It also opens a special see-through window called the **Model X-Ray** so she can watch how the computer brain thought about her numbers without any magic tricks.

---

## 2. Who Uses It and Why

Real businesses need to know their future income before bills arrive.

| Who | Their Real Life | Why They Use RevCast |
|---|---|---|
| **Private Tutor / Freelancer** | Earns money teaching students. Income dips in summer holidays and spikes before exams. | Wants to know if they can afford new equipment in June when tuition fees drop. |
| **Cafe / Restaurant Owner** | Sells coffee and pastries. Rainy months are slow, holiday months are packed. | Needs to know how many staff to hire next November without running out of cash. |
| **Company Finance Analyst** | Tracks 5 different software products across 7 years of sales. | Wants an honest comparison between simple math and modern neural networks before presenting to the boss. |

---

## 3. Map of This Guide

This guide is split into 12 short books inside `docs/guide/`. Here is what each book covers:

| Book File | What Is Inside |
|---|---|
| `00_START_HERE.md` | *You are here.* Quick overview, user personas, and reading order. |
| `01_BIG_PICTURE.md` | The whole story from file upload to forecast chart, how parts talk to each other, and honest limitations. |
| `02_FILE_BY_FILE.md` | A complete walking tour of every single folder and file in the project, with a safety badge for editing. |
| `03_THE_MODELS_EXPLAINED.md` | How each of the 6 forecasting models works, their settings, and how to read the error scores. |
| `04_THE_XRAY_EXPLAINED.md` | What each of the 7 X-Ray stations shows, what is real data vs illustration, and how to edit them. |
| `05_FRONTEND_AND_DESIGN.md` | Every page, chart, colour token, font, and motion rule in the user interface. |
| `06_BACKEND_AND_DATABASE.md` | The server engine, database tables, how a forecasting job runs in the background, and login security. |
| `07_HOW_TO_CHANGE_THINGS.md` | Step-by-step cooking recipes: change colors, text, models, charts, or add your own dataset. |
| `08_RUN_TEST_DEPLOY.md` | How to start the app on your laptop, run tests, and host it on the internet cheaply. |
| `09_EXPLAIN_IT_TO_OTHERS.md` | 30-second pitches, a 10-minute presentation script, 25 common questions and answers, and what NOT to say. |
| `10_TERMS_TO_LOOK_UP.md` | Every bold concept grouped by category, plus a prompt you can paste into ChatGPT or Claude. |
| `11_SPEC_VS_REALITY.md` | An honest checklist comparing what the written plan asked for against what is actually built and working. |

---

## 4. Suggested Reading Order

You do not have to read everything at once. Follow this path:

1. **Today (15 minutes):**
   - Read this file (`00_START_HERE.md`).
   - Read `01_BIG_PICTURE.md` so you understand the whole journey.
   - Read `09_EXPLAIN_IT_TO_OTHERS.md` (the 30-second pitch section) so you can tell a friend what you own.
2. **When you want to see the code without fear (30 minutes):**
   - Read `02_FILE_BY_FILE.md` to see what each file does.
   - Read `03_THE_MODELS_EXPLAINED.md` and `04_THE_XRAY_EXPLAINED.md`.
3. **When you want to change or launch it:**
   - Use `07_HOW_TO_CHANGE_THINGS.md` like a cookbook.
   - Follow `08_RUN_TEST_DEPLOY.md` to put it live on the web.
   - Check `11_SPEC_VS_REALITY.md` before making big promises to clients.

> **Tip:** Whenever you see a word in **bold**, do not worry if you have never heard it before. We give you its one-line meaning in this project, and you can look it up in `10_TERMS_TO_LOOK_UP.md` later.
