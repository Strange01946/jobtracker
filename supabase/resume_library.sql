-- Run once in the Supabase SQL Editor after setup.sql.
create table if not exists public.resume_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  name text not null,
  path text not null unique,
  created_at timestamptz not null default now(),
  unique (user_id, slot),
  check (path like user_id::text || '/library/%')
);

alter table public.resume_library enable row level security;
grant select, insert, delete on public.resume_library to authenticated;
drop policy if exists "Own resume library" on public.resume_library;
create policy "Own resume library" on public.resume_library for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
