-- Move all application tables, functions, and triggers from public to parsume schema.
-- This improves security by not exposing tables via Supabase's default PostgREST API
-- on the public schema. Only the parsume schema is explicitly exposed.

-- Create the new schema
create schema if not exists parsume;

-- Grant usage to authenticated and service_role
grant usage on schema parsume to authenticated, service_role, anon;
grant all on all tables in schema parsume to authenticated, service_role;
grant all on all sequences in schema parsume to authenticated, service_role;
alter default privileges in schema parsume grant all on tables to authenticated, service_role;
alter default privileges in schema parsume grant all on sequences to authenticated, service_role;

-- Move tables (RLS policies, indexes, and constraints are preserved)
alter table public.user_plans set schema parsume;
alter table public.usage_logs set schema parsume;
alter table public.api_keys set schema parsume;
alter table public.account_deletions set schema parsume;

-- Drop old functions (they reference public.* in their bodies)
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop function if exists public.check_and_log_usage(uuid, text);
drop function if exists public.rollback_usage(uuid, uuid);

-- Recreate handle_new_user in parsume schema
create or replace function parsume.handle_new_user()
returns trigger as $$
begin
  insert into parsume.user_plans (user_id, plan_tier, requests_per_month, total_requests)
  values (new.id, 'unpaid', 0, 0);
  return new;
end;
$$ language plpgsql security definer set search_path = parsume;

revoke execute on function parsume.handle_new_user() from public;
revoke execute on function parsume.handle_new_user() from anon;
revoke execute on function parsume.handle_new_user() from authenticated;

-- Recreate auth trigger pointing to parsume schema
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function parsume.handle_new_user();

-- Recreate check_and_log_usage in parsume schema
create or replace function parsume.check_and_log_usage(
  p_user_id uuid,
  p_endpoint text
) returns uuid as $$
declare
  v_plan parsume.user_plans%rowtype;
  v_count bigint;
  v_log_id uuid;
  v_is_overage boolean := false;
begin
  -- Lock the user's plan row to prevent concurrent reads
  select * into v_plan
  from parsume.user_plans
  where user_id = p_user_id
  for update;

  if v_plan is null then
    return null;
  end if;

  if v_plan.total_requests is not null then
    -- Starter pack / unpaid: check lifetime count (no overage allowed)
    select count(*) into v_count
    from parsume.usage_logs
    where user_id = p_user_id;

    if v_count >= v_plan.total_requests then
      return null;
    end if;
  else
    -- Subscription tier: check monthly count
    select count(*) into v_count
    from parsume.usage_logs
    where user_id = p_user_id
      and created_at >= date_trunc('month', now() at time zone 'utc');

    if v_count >= v_plan.requests_per_month then
      -- Quota exceeded — attempt overage via wallet
      if v_plan.overage_cost_per_request is null then
        return null;
      end if;

      if v_plan.wallet_balance < v_plan.overage_cost_per_request then
        return null;
      end if;

      -- Deduct from wallet atomically
      update parsume.user_plans
      set wallet_balance = wallet_balance - v_plan.overage_cost_per_request
      where user_id = p_user_id;

      v_is_overage := true;
    end if;
  end if;

  -- Insert the usage log with overage flag
  insert into parsume.usage_logs (user_id, endpoint, is_overage)
  values (p_user_id, p_endpoint, v_is_overage)
  returning id into v_log_id;

  return v_log_id;
end;
$$ language plpgsql security definer set search_path = parsume;

revoke execute on function parsume.check_and_log_usage(uuid, text) from public;
revoke execute on function parsume.check_and_log_usage(uuid, text) from anon;
revoke execute on function parsume.check_and_log_usage(uuid, text) from authenticated;

-- Recreate rollback_usage in parsume schema
create or replace function parsume.rollback_usage(
  p_log_id uuid,
  p_user_id uuid
) returns void as $$
declare
  v_is_overage boolean;
  v_overage_cost numeric(12, 2);
begin
  -- Check if the usage log was an overage request
  select is_overage into v_is_overage
  from parsume.usage_logs
  where id = p_log_id and user_id = p_user_id;

  if v_is_overage then
    -- Lock the plan row and read the overage cost
    select overage_cost_per_request into v_overage_cost
    from parsume.user_plans
    where user_id = p_user_id
    for update;

    if v_overage_cost is not null then
      update parsume.user_plans
      set wallet_balance = wallet_balance + v_overage_cost
      where user_id = p_user_id;
    end if;
  end if;

  delete from parsume.usage_logs where id = p_log_id and user_id = p_user_id;
end;
$$ language plpgsql security definer set search_path = parsume;

revoke execute on function parsume.rollback_usage(uuid, uuid) from public;
revoke execute on function parsume.rollback_usage(uuid, uuid) from anon;
revoke execute on function parsume.rollback_usage(uuid, uuid) from authenticated;

-- Update realtime publication
alter publication supabase_realtime drop table parsume.usage_logs;
alter publication supabase_realtime add table parsume.usage_logs;
