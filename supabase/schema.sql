-- BisayaBuddy Cloud Progress Schema (Supabase Postgres)
-- Safe for public apps: Row Level Security (RLS) restricts every row to its owner.
-- Run this once in Supabase Dashboard -> SQL Editor -> New query.

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp integer not null default 0,
  streak integer not null default 0,
  longest_streak integer not null default 0,
  last_active_date text,
  daily_xp integer not null default 0,
  daily_xp_date text,
  daily_goal_xp integer not null default 40,
  completed_lessons jsonb not null default '{}'::jsonb,
  word_mastery jsonb not null default '{}'::jsonb,
  voice_settings jsonb not null default '{}'::jsonb,
  display_name text,
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- Enable Row Level Security (REQUIRED before exposing to browsers)
alter table public.user_progress enable row level security;

-- Drop existing policies so this script is safely re-runnable
drop policy if exists "Users can view their own progress" on public.user_progress;
drop policy if exists "Users can insert their own progress" on public.user_progress;
drop policy if exists "Users can update their own progress" on public.user_progress;
drop policy if exists "Users can delete their own progress" on public.user_progress;

create policy "Users can view their own progress"
  on public.user_progress
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on public.user_progress
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own progress"
  on public.user_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own progress"
  on public.user_progress
  for delete
  using (auth.uid() = user_id);

-- Auto-refresh updated_at on every save
create or replace function public.handle_user_progress_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists set_user_progress_updated_at on public.user_progress;

create trigger set_user_progress_updated_at
  before update on public.user_progress
  for each row
  execute procedure public.handle_user_progress_updated_at();
