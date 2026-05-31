-- ============================================================================
-- LiveLuxe Owner Dashboard — initial schema
-- Run in the Supabase SQL editor (or `supabase db push`).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.owner_profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  email                text unique not null,
  name                 text not null,
  hostaway_listing_ids integer[] not null default '{}',
  is_admin             boolean not null default false,
  created_at           timestamptz not null default now()
);

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.owner_profiles (id) on delete cascade,
  sender     text not null check (sender in ('owner', 'admin')),
  body       text not null,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.owner_stay_requests (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.owner_profiles (id) on delete cascade,
  listing_id integer not null,
  check_in   date not null,
  check_out  date not null,
  notes      text,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

create index if not exists messages_owner_created_idx
  on public.messages (owner_id, created_at);
create index if not exists stay_requests_owner_idx
  on public.owner_stay_requests (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper: is the current user an admin?  SECURITY DEFINER avoids RLS recursion.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.owner_profiles where id = auth.uid()),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- The app's API routes use the service role (which bypasses RLS) and enforce
-- scoping in code; these policies are defence-in-depth for any direct client
-- access with the anon key + a user session.
-- ---------------------------------------------------------------------------
alter table public.owner_profiles      enable row level security;
alter table public.messages            enable row level security;
alter table public.owner_stay_requests enable row level security;

-- owner_profiles: read own row, or anything if admin.
drop policy if exists owner_profiles_select on public.owner_profiles;
create policy owner_profiles_select on public.owner_profiles
  for select using (id = auth.uid() or public.is_admin());

-- messages
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
  for select using (owner_id = auth.uid() or public.is_admin());

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
  for insert with check (
    (sender = 'owner' and owner_id = auth.uid())
    or (sender = 'admin' and public.is_admin())
  );

drop policy if exists messages_update on public.messages;
create policy messages_update on public.messages
  for update using (owner_id = auth.uid() or public.is_admin());

-- owner_stay_requests
drop policy if exists stay_requests_select on public.owner_stay_requests;
create policy stay_requests_select on public.owner_stay_requests
  for select using (owner_id = auth.uid() or public.is_admin());

drop policy if exists stay_requests_insert on public.owner_stay_requests;
create policy stay_requests_insert on public.owner_stay_requests
  for insert with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists stay_requests_update on public.owner_stay_requests;
create policy stay_requests_update on public.owner_stay_requests
  for update using (public.is_admin());
