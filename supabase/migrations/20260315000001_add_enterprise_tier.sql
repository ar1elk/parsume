-- Add 'enterprise' to plan_tier check constraint
alter table public.user_plans drop constraint if exists user_plans_plan_tier_check;
alter table public.user_plans add constraint user_plans_plan_tier_check
  check (plan_tier in ('free', 'basic', 'pro', 'enterprise'));
