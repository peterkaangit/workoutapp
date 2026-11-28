-- =====================================================================
-- Rebuild workout app: database schema for Supabase (Postgres)
--
-- How to use: Supabase dashboard -> SQL Editor -> New query -> paste this
-- whole file -> Run. Safe to re-run.
--
-- Security model in one sentence: every row stores the id of the user who
-- created it, and Row Level Security (RLS) rules make the database itself
-- refuse to show or change rows that belong to anyone else.
-- =====================================================================

-- Your settings (one row per user)
create table if not exists public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Gym strength sessions. The list of exercises and sets is stored as JSON
-- (one document per session), which keeps things simple for a personal app.
create table if not exists public.strength_sessions (
  id            uuid primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  performed_at  timestamptz not null,
  block_index   int not null,
  week_in_block int not null,
  session_key   text not null,
  check_in      text not null,
  effort        int check (effort between 1 and 10),
  protein       boolean not null default false,
  notes         text not null default '',
  exercises     jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now()
);

-- Runs, bike and rowing sessions
create table if not exists public.cardio_sessions (
  id                   uuid primary key,
  user_id              uuid not null default auth.uid() references auth.users(id) on delete cascade,
  performed_at         timestamptz not null,
  modality             text not null check (modality in ('run','bike','row','other')),
  workout_id           text,
  duration_min         numeric not null check (duration_min > 0),
  distance_km          numeric,
  avg_hr               int check (avg_hr between 30 and 230),
  max_hr               int check (max_hr between 30 and 240),
  effort               int check (effort between 1 and 10),
  completed_as_planned boolean not null default true,
  notes                text not null default '',
  created_at           timestamptz not null default now()
);

-- Weigh-ins and resting heart rate
create table if not exists public.body_entries (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  measured_on date not null,
  weight_kg   numeric check (weight_kg between 30 and 300),
  resting_hr  int check (resting_hr between 25 and 150),
  notes       text not null default '',
  created_at  timestamptz not null default now()
);

create index if not exists strength_user_date on public.strength_sessions (user_id, performed_at desc);
create index if not exists cardio_user_date   on public.cardio_sessions (user_id, performed_at desc);
create index if not exists body_user_date     on public.body_entries (user_id, measured_on desc);

-- ---------------------------------------------------------------------
-- Row Level Security: turn it on, then allow each user only their rows.
-- ---------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.strength_sessions enable row level security;
alter table public.cardio_sessions   enable row level security;
alter table public.body_entries      enable row level security;

do $$
declare t text;
begin
  foreach t in array array['profiles','strength_sessions','cardio_sessions','body_entries'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
