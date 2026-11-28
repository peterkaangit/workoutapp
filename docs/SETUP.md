# Setup guide: from code to app on your iPhone

You'll do these steps yourself. Each step says **what** to do and **why**.
Budget about 30–45 minutes. Everything here is on free plans.

Read [HOW-IT-WORKS.md](HOW-IT-WORKS.md) first if you want the big picture.

---

## Step 0: Try it on your computer (optional)

**Why:** see the app running before touching any accounts.

1. Install Node.js (LTS version) from nodejs.org.
2. In a terminal, in this project folder:
   ```
   npm install
   npm run dev
   ```
3. Open the address it prints (like `http://localhost:5173`). It runs in demo mode.

---

## Step 1: Create the database (Supabase)

**Why:** this is where your workouts will live, and it handles login.

1. Go to **supabase.com** → *Start your project* → sign in with GitHub.
2. *New project*. Name it `rebuild`, pick a strong database password (save it in
   your password manager, you won't need it day to day), choose the region
   closest to you (e.g. *West EU*). Wait ~2 minutes while it sets up.
3. Left sidebar → **SQL Editor** → *New query*. Open `supabase/schema.sql` from
   this repo, copy everything, paste it in, press **Run**. You should see
   "Success. No rows returned".
   - **What just happened:** you created 4 tables (profile, strength sessions,
     cardio sessions, body entries) and turned on Row Level Security so each
     user can only ever see their own rows.
4. Left sidebar → **Table Editor**. You should see the four tables. Each has a
   green "RLS enabled" badge. That badge is your security.
5. Left sidebar → **Project Settings → API** (or *Connect* button at the top).
   Copy two values somewhere for Step 3:
   - **Project URL** (looks like `https://abcd1234.supabase.co`)
   - **anon public** key (a long string starting with `eyJ...`)
   - ⚠️ Do **not** copy the `service_role` key anywhere. It bypasses all security.

---

## Step 2: Put the site on Netlify

**Why:** same as your static sites, except now Netlify *builds* the app from
the code on GitHub, and rebuilds automatically on every change.

1. Go to **app.netlify.com** → *Add new site* → *Import an existing project* →
   **GitHub** → choose `workoutapp`.
2. Netlify reads `netlify.toml` and fills in the settings for you
   (build command `npm run build`, publish directory `dist`). Leave them.
3. Before deploying, open **Add environment variables** (or do it right after
   in *Site configuration → Environment variables*) and add:

   | Key | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL from Step 1 |
   | `VITE_SUPABASE_ANON_KEY` | anon public key from Step 1 |
   | `SUPABASE_URL` | same Project URL |
   | `SUPABASE_ANON_KEY` | same anon key |

   - **Why twice?** `VITE_…` copies are baked into the website for your phone.
     The plain copies are for the server function (future AI coach).
4. **Deploy**. When it finishes you get a URL like `https://something.netlify.app`.
   You can rename it under *Site configuration → Change site name*.
5. If you added the variables *after* the first deploy: *Deploys → Trigger deploy →
   Deploy site*. Variables are only read during a build.

---

## Step 3: Tell Supabase about your site, then create your account

**Why:** Supabase sends confirmation emails with links, and it needs to know
which website those links should go back to.

1. Supabase → **Authentication → URL Configuration**:
   - *Site URL*: your Netlify URL (e.g. `https://rebuild-peter.netlify.app`)
   - *Redirect URLs*: add the same URL.
2. Open your Netlify URL on your phone or computer → *First time? Create your
   account* → email + a strong password → *Sign up*.
3. Click the confirmation link in the email. Then sign in.
4. Check it worked: log a weigh-in, then in Supabase → **Table Editor →
   body_entries** you'll see your row appear. That's the whole loop working.

---

## Step 4: Lock the door behind you

**Why:** right now anyone who finds the URL could create an account. They still
couldn't see *your* data (RLS), but there's no reason to let them in at all.

1. Supabase → **Authentication → Sign In / Providers** (may be under
   *Authentication → Settings*) → turn **off** *Allow new users to sign up*.
2. Done. Your existing account still works; nobody new can register.

---

## Step 5: Put it on your iPhone home screen

1. Open the Netlify URL in **Safari**.
2. Share button → **Add to Home Screen** → *Add*.
3. Open it from the home screen and sign in once. It runs full-screen like an app.

---

## Later: the AI coach (not needed yet)

When we build the "ask Claude for a new program" feature:

1. Create an API key at **platform.claude.com** (separate from your Claude chat
   subscription; it's pay-as-you-go, so set a monthly spend limit there).
2. In Netlify → *Environment variables*, add:
   - `ANTHROPIC_API_KEY` = your key (**never** with a `VITE_` prefix)
   - `ALLOWED_EMAILS` = the email you sign in with
3. Redeploy. The key stays on Netlify's servers; your phone never sees it.

---

## When something goes wrong

| Symptom | Likely cause |
|---|---|
| App still says "Demo mode" on Netlify | `VITE_` variables missing or added after the build. Check names, then *Trigger deploy*. |
| "Invalid login credentials" | Email not confirmed yet, or wrong password. |
| Confirmation link opens localhost | Site URL in Step 3 not set. |
| "Couldn't save: new row violates row-level security policy" | You're not signed in, or schema.sql wasn't run fully. Re-run it. |
| Build fails on Netlify | Open the deploy log; the last red lines say what broke. Send them to me. |
