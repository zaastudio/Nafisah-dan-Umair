-- ============================================================================
-- Wedding Wishes — Supabase schema
-- Run this once in: Supabase Dashboard → SQL Editor → New query → Run
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1) Table -------------------------------------------------------------------
create table if not exists public.wishes (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  message    text        not null,
  created_at timestamptz not null default now(),

  -- Server-side validation (mirrors the checks done in the browser)
  constraint wishes_name_length    check (char_length(btrim(name))    between 2 and 60),
  constraint wishes_message_length check (char_length(btrim(message)) between 3 and 500)
);

-- Newest-first reads
create index if not exists wishes_created_at_idx
  on public.wishes (created_at desc);

-- 2) Row Level Security ------------------------------------------------------
alter table public.wishes enable row level security;

-- Start from a clean slate so this script can be re-run safely
drop policy if exists "Public can read wishes"   on public.wishes;
drop policy if exists "Public can submit wishes" on public.wishes;

-- Anyone can READ wishes
create policy "Public can read wishes"
  on public.wishes
  for select
  to anon, authenticated
  using (true);

-- Anyone can INSERT a wish, but only a valid one.
-- (id / created_at are always server-generated; see the grant below.)
create policy "Public can submit wishes"
  on public.wishes
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(name))    between 2 and 60
    and char_length(btrim(message)) between 3 and 500
  );

-- NOTE: there is intentionally NO update or delete policy.
-- Visitors cannot edit or remove wishes. To moderate, use the Table Editor
-- in the dashboard (which uses your admin role, not the public key).

-- 3) Privileges --------------------------------------------------------------
revoke all on public.wishes from anon, authenticated;
grant  select on public.wishes to anon, authenticated;
-- Visitors may only supply name + message (not id or created_at):
grant  insert (name, message) on public.wishes to anon, authenticated;
