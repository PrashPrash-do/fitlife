# ProFit AI

A free fitness and nutrition tracker for gym-goers: scan meals with AI, hit your protein target, plan workouts and keep your daily streak. Works as a website and as an Android app.

**Website:** https://prashprash-do.github.io/fitlife/
**Android APK:** https://github.com/PrashPrash-do/fitlife/releases/download/latest/FitLife.apk (allow "install unknown apps" on your phone)

## Screenshots

| Home | Scan | Cook with what you have |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home.png" width="240" alt="Home: steps, calories and protein"> | <img src="docs/screenshots/scan.png" width="240" alt="Scan a meal photo with AI"> | <img src="docs/screenshots/pantry.png" width="240" alt="High-protein meals from your ingredients"> |

| Macros | Train | Coach |
|:---:|:---:|:---:|
| <img src="docs/screenshots/macros.png" width="240" alt="Macro targets and daily minimums"> | <img src="docs/screenshots/train.png" width="240" alt="Workout planner and streaks"> | <img src="docs/screenshots/coach.png" width="240" alt="AI Coach chat"> |

*Screenshots show sample data.*

## Features

- **AI meal scan:** photograph a plate and get calories, protein, carbs and fats. Review, then log it.
- **AI Coach:** chat about food, workouts and habits. It knows your targets and today's totals.
- **Macros:** daily calorie, protein, carb and fat targets worked out from your body and goal, with daily minimums and a macro cheat sheet (ISSN, National Academies, ICMR-NIN).
- **Cook with what you have:** photograph your ingredients or type them, and get high-protein meals to cook. Works without AI too.
- **Health reports:** upload a blood test or lab report (photo or PDF). The AI lists each result, flags what is low or high and suggests foods and habits. Separate consent, nothing stored on the server.
- **Steps:** steps, distance and calories burned on the Home page.
- **In-app updates:** the Android app shows new versions and installs them in one tap.
- **Training:** weekly planner (gym, bodybuilding, calisthenics, home, circuit), daily checklist, routine, monthly sheet, daily photos and streaks.
- **Protein Chef:** high-protein recipes with videos.
- **Health Connect (Android):** steps, active calories, heart rate and workouts.
- **Accounts:** log in with email or Google; your data and photos follow you to a new phone.
- **Privacy:** data is private to each user (row-level security). You can erase your data or delete your account in Settings.

## Built with

React 18, TypeScript, Vite, Tailwind, Capacitor (Android), Supabase (login, database, photo storage, AI function) and Google Gemini. GitHub Actions builds the site and the APK.

## Develop

```
npm install
npm run dev      # local site
npm run build    # output in dist/
```

The database schema is in `supabase/schema.sql` and the AI function in `supabase/functions/ai/`. The AI function needs a `GEMINI_API_KEY` secret.
