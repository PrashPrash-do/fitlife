# ProFit AI (branch `profit-ai`)

React + Vite + Tailwind version of the app, built from your `profit_ai_gym_nutrition_activity_ai_food_scanner.tsx` design.
Build: `npm install && npm run build` (output `dist/`). The GitHub Actions workflows build it, publish the site, and make `FitLife.apk`.

Changes from the original file: no fake sample data; Gemini key + model set in Settings (stored on-device, sent as a header, not in the URL);
real error messages from the AI; per-day food log; activity entered manually per day; weight history + chart; first-run goal setup.
Android app: syncs today's steps, active calories, heart rate and workouts from Health Connect (needs Android 8+).
Workout tab: weekly exercise planner (gym, bodybuilding, calisthenics, home, circuit), daily checklist and routine, monthly sheet.
Training tab: exercise planner, daily and monthly sheets, routine checklist, daily photos and streaks.
Design: dark base, neon lime accent, orange streaks, blue data (tailwind.config.js); Inter + Barlow Condensed fonts.
Accounts and cloud sync: Supabase (schema in supabase/schema.sql).
Not done: real home-screen widgets (native Android work), iOS app.

---

# FitLife

Calorie, water, workout, steps and weight-goal tracker. All data stays on your phone (localStorage).

## Features
- Goal setup (current → ideal weight) → daily calorie, water, protein and step targets
- 📸 Photo food scan (Gemini or Claude vision, your own API key) → review → added to the day
- Manual food + quick-add Indian staples, macros
- Water tracker, workouts (MET-based kcal), steps
- Weight log + charts, 7-day calorie view, JSON backup/restore
- Works offline, installable as a PWA

## Install on your phone
**Option A – APK:** push to GitHub → Actions → "Build Android APK" → download `FitLife.apk` from *Releases → latest* (or the run's Artifacts). Allow "install unknown apps" on Android.

**Option B – Website (Windows / Mac / Linux / any browser):** every push to `main` deploys `www/` via GitHub Pages (workflow "Deploy website"). Open the site URL from Settings → Pages. Chrome/Edge: address bar ⊕ "Install FitLife"; Safari on Mac: File → Add to Dock. It then runs in its own window, offline. Note: Pages on a *private* repo needs a paid GitHub plan; on a free plan, make the repo public (your data never goes to the repo — it stays in each browser) or just run `www/index.html` locally.

## Fitness band / Google Fit
The Android APK reads from **Health Connect** (band and watch apps write into it) via `@capgo/capacitor-health`; see `src/health.ts` and `scripts/android-health.mjs`. On the web, enter totals manually.


## Download (Android)

- Latest APK: https://github.com/PrashPrash-do/fitlife/releases/download/latest/FitLife.apk
- Version 3.0.0: https://github.com/PrashPrash-do/fitlife/releases/tag/v3.0.0 (file `ProFit-AI-v3.0.0.apk`)
- All versions: https://github.com/PrashPrash-do/fitlife/releases

To publish a new version, change `version` in `package.json` and push; the build creates a release named `v<version>`.
Install steps: download the APK on your phone, open it, and allow "install unknown apps" for your browser if asked.

## AI

The AI food scan and AI Coach call the Supabase function in `supabase/functions/ai` (Gemini `gemini-2.5-flash-lite`, 20 requests per user per day).
Set the secret `GEMINI_API_KEY` in Supabase: Edge Functions, Secrets. Users can also paste their own Gemini key in Settings.
