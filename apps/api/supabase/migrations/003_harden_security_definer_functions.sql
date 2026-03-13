-- Fix CRITICAL: Revoke direct execution of SECURITY DEFINER functions from
-- non-service roles. Without this, any authenticated user can call these via
-- supabase.rpc() and manipulate quotas across users.
--
-- Fix HIGH: Add SET search_path = public to all SECURITY DEFINER functions
-- to prevent search-path injection attacks.
--
-- Fix MEDIUM: Align plan_tier CHECK constraint with TypeScript PlanTier enum
-- (replace 'enterprise' with 'basic').
--
-- Fix MEDIUM: Align free tier total_requests default with PLAN_LIMITS in
-- plan.types.ts (10 → 20).

-- ============================================================
-- 1. Fix plan_tier CHECK constraint: enterprise → basic
-- ============================================================
alter table public.user_plans
  drop constraint if exists user_plans_plan_tier_check;

alter table public.user_plans
  add constraint user_plans_plan_tier_check
  check (plan_tier in ('free', 'basic', 'pro'));

-- ============================================================
-- 2. Fix free tier total_requests default (10 → 20)
-- ============================================================
alter table public.user_plans
  alter column total_requests set default 20;

-- ============================================================
-- 3. Harden handle_new_user() — set search_path, fix total_requests
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_plans (user_id, plan_tier, requests_per_month, total_requests)
  values (new.id, 'free', 0, 20);
  return new;
end;
$$ language plpgsql security definer set search_path = public;

revoke execute on function public.handle_new_user() from public;
revoke execute on function public.handle_new_user() from anon;
revoke execute on function public.handle_new_user() from authenticated;

-- ============================================================
-- 4. Harden check_and_log_usage() — set search_path
-- ============================================================
create or replace function public.check_and_log_usage(
  p_user_id uuid,
  p_endpoint text
) returns uuid as $$
declare
  v_plan public.user_plans%rowtype;
  v_count bigint;
  v_log_id uuid;
begin
  -- Lock the user's plan row to prevent concurrent reads
  select * into v_plan
  from public.user_plans
  where user_id = p_user_id
  for update;

  if v_plan is null then
    return null;
  end if;

  if v_plan.total_requests is not null then
    -- Free/trial tier: check lifetime count
    select count(*) into v_count
    from public.usage_logs
    where user_id = p_user_id;

    if v_count >= v_plan.total_requests then
      return null;
    end if;
  else
    -- Paid tier: check monthly count
    select count(*) into v_count
    from public.usage_logs
    where user_id = p_user_id
      and created_at >= date_trunc('month', now() at time zone 'utc');

    if v_count >= v_plan.requests_per_month then
      return null;
    end if;
  end if;

  -- Atomically insert the usage log and return its ID
  insert into public.usage_logs (user_id, endpoint)
  values (p_user_id, p_endpoint)
  returning id into v_log_id;

  return v_log_id;
end;
$$ language plpgsql security definer set search_path = public;

-- Re-revoke after CREATE OR REPLACE (resets grants)
revoke execute on function public.check_and_log_usage(uuid, text) from public;
revoke execute on function public.check_and_log_usage(uuid, text) from anon;
revoke execute on function public.check_and_log_usage(uuid, text) from authenticated;

-- ============================================================
-- 5. Harden rollback_usage() — set search_path
-- ============================================================
create or replace function public.rollback_usage(
  p_log_id uuid
) returns void as $$
begin
  delete from public.usage_logs where id = p_log_id;
end;
$$ language plpgsql security definer set search_path = public;

revoke execute on function public.rollback_usage(uuid) from public;
revoke execute on function public.rollback_usage(uuid) from anon;
revoke execute on function public.rollback_usage(uuid) from authenticated;

-- ============================================================
-- 6. Harden update_updated_at() — not SECURITY DEFINER but good practice
-- ============================================================
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = public;
