-- ==========================================================================
-- Migration: Create core tables for plan gating and usage tracking
-- Tables: user_plans, usage_logs
-- Triggers: auto-create free plan on signup, auto-update updated_at
-- ==========================================================================

-- -----------------------------------------------
-- Plan tier enum-like constraint values:
--   'free'  — trial tier, 20 lifetime requests
--   'basic' — $19/mo, 500 requests/month
--   'pro'   — $69/mo, 2000 requests/month
-- -----------------------------------------------

-- User plans table
create table if not exists public.user_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_tier text not null default 'free'
    check (plan_tier in ('free', 'basic', 'pro')),
  requests_per_month int not null default 0,
  total_requests int default 20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

-- Usage logs table
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  created_at timestamptz not null default now()
);

-- Indexes for fast lookups
create index if not exists idx_usage_logs_user_created
  on public.usage_logs (user_id, created_at desc);

create index if not exists idx_user_plans_user_id
  on public.user_plans (user_id);

-- -----------------------------------------------
-- Enable RLS on ALL tables
-- -----------------------------------------------
alter table public.user_plans enable row level security;
alter table public.usage_logs enable row level security;

-- -----------------------------------------------
-- RLS policies: users can read their own data only
-- -----------------------------------------------
create policy "Users can view own plan"
  on public.user_plans for select
  using (auth.uid() = user_id);

create policy "Users can view own usage"
  on public.usage_logs for select
  using (auth.uid() = user_id);

-- -----------------------------------------------
-- Trigger: auto-create free plan for new users
-- (20 lifetime requests, 0 monthly)
-- -----------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_plans (user_id, plan_tier, requests_per_month, total_requests)
  values (new.id, 'free', 0, 20);
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- Restrict execution to service_role only (trigger runs as definer)
revoke execute on function public.handle_new_user() from public;
revoke execute on function public.handle_new_user() from anon;
revoke execute on function public.handle_new_user() from authenticated;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------
-- Trigger: auto-update updated_at timestamp
-- -----------------------------------------------
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = public;

create or replace trigger user_plans_updated_at
  before update on public.user_plans
  for each row execute function public.update_updated_at();
