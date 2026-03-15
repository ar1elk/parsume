-- Add 'enterprise' to plan_tier check constraint
alter table public.user_plans drop constraint if exists user_plans_plan_tier_check;
alter table public.user_plans add constraint user_plans_plan_tier_check
  check (plan_tier in ('free', 'basic', 'pro', 'enterprise'));

-- Add enterprise seed user
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, confirmation_token, raw_app_meta_data, raw_user_meta_data, is_super_admin)
values (
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'enterprise@test.local',
  crypt('password123', gen_salt('bf')),
  now(),
  now(),
  now(),
  '',
  '{"provider":"email","providers":["email"]}',
  '{}',
  false
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(),
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  'enterprise@test.local',
  jsonb_build_object('sub', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'email', 'enterprise@test.local'),
  'email',
  now(),
  now(),
  now()
) on conflict do nothing;

insert into public.user_plans (user_id, plan_tier, requests_per_month, total_requests)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'enterprise', 5000, null)
on conflict (user_id) do nothing;
