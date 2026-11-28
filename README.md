# Rebuild: personal training log

A mobile-first web app for strength (gym) and conditioning (run, bike, row),
body weight and heart-rate tracking, with a conservative program that builds
up slowly.

- **[docs/SETUP.md](docs/SETUP.md)**: step-by-step deploy guide (Supabase + Netlify + iPhone)
- **[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)**: how hosting, database, login and security connect
- **[docs/TRAINING.md](docs/TRAINING.md)**: how the training plan and progression work

## Stack

| Piece | What | Why |
|---|---|---|
| React + TypeScript + Vite | The app | Popular, well documented, fast |
| Netlify | Hosting + serverless functions | Familiar; auto-deploys from GitHub |
| Supabase | Postgres database + login | Free tier, built-in auth, Row Level Security |

## Commands

```
npm install      # once
npm run dev      # run locally (demo mode unless .env is filled in)
npm test         # training-logic tests
npm run build    # production build (what Netlify runs)
```

Copy `.env.example` to `.env` to connect a local run to Supabase.

## Theming

All visual styling flows from CSS variables in `src/styles/tokens.css`, so a
new design direction can be applied there without touching the screens.
