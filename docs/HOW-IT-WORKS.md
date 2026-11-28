# How the pieces fit together

Your old Netlify sites were **static**: Netlify stored some HTML files and handed
the same files to everyone. Nothing you typed into the page went anywhere.

This app adds three things a static site doesn't have:

1. **A database** to remember your workouts (Supabase).
2. **Login** so the database knows which rows are yours (Supabase Auth).
3. **Server code** for secrets that must never be in the browser (Netlify Functions).

## The picture

```
  Your iPhone (Safari / home-screen app)
  ┌──────────────────────────────────────┐
  │  The app (React code, runs on phone) │
  │  • screens, buttons, charts          │
  │  • training logic (what to lift)     │
  └───────┬───────────────────┬──────────┘
          │ 1. download app   │ 2. read/save your data
          ▼                   ▼
  ┌──────────────┐     ┌─────────────────────────────┐
  │   Netlify    │     │          Supabase           │
  │ hosts files  │     │  Auth: who are you?         │
  │ + Functions  │     │  Postgres database          │
  │ (server code)│     │  RLS: only YOUR rows        │
  └──────┬───────┘     └─────────────────────────────┘
         │ 3. (later) AI coach, with the secret key
         ▼
  ┌──────────────┐
  │  Claude API  │
  └──────────────┘
  ▲
  GitHub: stores the code. Every change pushed here → Netlify rebuilds the site.
```

## Step by step: what happens when you log a set

1. **You open the site.** Netlify sends your phone the app (HTML, CSS, JavaScript).
   This part is exactly like your static sites.
2. **You sign in.** The app sends your email and password to Supabase. Supabase
   checks them and gives the app a **token**: a signed, time-limited pass that
   says "this is Peter". The app keeps it on your phone.
3. **You tap ✓ on a set and save the session.** The app sends the session to
   Supabase together with the token.
4. **Supabase checks the token**, works out your user id, and the database's
   **Row Level Security (RLS)** rule says: *you may only insert or read rows
   where `user_id` is your own id*. The row is saved with your id stamped on it.
5. **Next time you open the app** (on any device), it asks for "all my sessions",
   and RLS makes sure that's exactly what comes back, nothing of anyone else's.

## Why there are two kinds of keys

| Key | Where it lives | Is it secret? | Why |
|---|---|---|---|
| Supabase URL + **anon key** | In the website code (`VITE_…` variables) | No, it's public by design | It only lets someone *ask*. RLS decides what they get, and without a login they get nothing. |
| Supabase **service_role** key | Nowhere in this app | **Yes, very** | It bypasses RLS. Never put it in the website. We don't need it. |
| **Claude API key** | Netlify environment variables only | **Yes** | Anyone holding it can spend your money. Only the server function reads it. |

Rule of thumb: anything starting with `VITE_` ends up in the browser and is
public. Secrets never get that prefix.

## The Netlify Function (future AI coach)

`netlify/functions/coach.mts` is a small piece of code that runs on Netlify's
servers, not on your phone. When the app later asks for a new program:

1. The app sends your request plus your Supabase token to `/.netlify/functions/coach`.
2. The function asks Supabase "is this token valid, and whose is it?"
3. It checks the email is in `ALLOWED_EMAILS` (just you).
4. Only then does it call Claude with the secret key, and sends back the answer.

So even if someone finds the function's URL, they can't use it without being
signed in as you. It's switched off until you add `ANTHROPIC_API_KEY`.

## Demo mode

If the Supabase settings are empty, the app saves to your browser's own storage
(`localStorage`) instead. Good for trying things out, but it's only on that one
phone and is lost if you clear Safari's data. Once Supabase is connected, the
real database takes over.

## Where things are in the code

| Folder / file | What it is |
|---|---|
| `src/screens/` | One file per screen (Today, Lift, Cardio, Progress, Body, Settings, sign-in) |
| `src/training/` | The coaching brain: exercise library, strength progression, conditioning ladders |
| `src/data/store.ts` | The only code that talks to storage (Supabase or local) |
| `src/styles/tokens.css` | All colours and sizes. The new visual design will mostly change this file. |
| `supabase/schema.sql` | Creates the database tables and the security rules |
| `netlify/functions/coach.mts` | Server-side code for the future AI coach |
| `netlify.toml` | Tells Netlify how to build the site, plus security headers |
