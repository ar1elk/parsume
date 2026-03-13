-- Atomic check-and-log function to prevent race condition quota bypass.
-- Locks the user_plans row, checks quota, and inserts usage log in a single transaction.
-- Returns the inserted usage_logs row ID (uuid) on success, or NULL if quota exceeded.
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
$$ language plpgsql security definer;

-- Rollback function: delete a specific usage log entry by its exact ID.
-- Used when a request fails after quota was reserved.
create or replace function public.rollback_usage(
  p_log_id uuid
) returns void as $$
begin
  delete from public.usage_logs where id = p_log_id;
end;
$$ language plpgsql security definer;
