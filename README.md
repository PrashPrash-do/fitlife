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
Google Fit APIs were shut down; Android now uses **Health Connect** (Google Fit, Mi Band, Fitbit, Samsung Health, etc. write into it). A web page can't read it, so it needs a native plugin in the APK:
1. `npm i capacitor-health-connect` (or similar Health Connect plugin) and `npx cap sync`
2. Add the Health Connect permissions to `android/app/src/main/AndroidManifest.xml`
3. Call the plugin from `index.html` to read `Steps` and write them into `D().steps`.
Until then, enter steps manually on the Today tab.
