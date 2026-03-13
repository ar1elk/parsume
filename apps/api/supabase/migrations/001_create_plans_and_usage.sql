-- User plans table
create table if not exists public.user_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_tier text not null default 'free'
    check (plan_tier in ('free', 'pro', 'enterprise')),
  requests_per_month int not null default 0,
  total_requests int default 10,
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

-- Enable RLS
alter table public.user_plans enable row level security;
alter table public.usage_logs enable row level security;

-- RLS policies: users can read their own data
create policy "Users can view own plan"
  on public.user_plans for select
  using (auth.uid() = user_id);

create policy "Users can view own usage"
  on public.usage_logs for select
  using (auth.uid() = user_id);

-- Auto-create free plan for new users (10 lifetime requests, 0 monthly)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_plans (user_id, plan_tier, requests_per_month, total_requests)
  values (new.id, 'free', 0, 10);
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-update updated_at
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create or replace trigger user_plans_updated_at
  before update on public.user_plans
  for each row execute function public.update_updated_at();
