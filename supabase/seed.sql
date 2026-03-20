-- ==========================================================================
-- Seed data for local development
-- Creates test users via Supabase Auth and their plan records.
-- ==========================================================================

-- Note: In local Supabase, inserting into auth.users triggers the
-- handle_new_user() function which auto-creates an 'unpaid' plan.
-- We then upgrade specific users to paid tiers for testing.

-- Create test users (Supabase Auth format)
-- The trigger will auto-create unpaid plans for each user.
insert into auth.users (
  id,
  instance_id,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  aud,
  role
) values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '00000000-0000-0000-0000-000000000000',
    'unpaid@test.local',
    crypt('password123', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Unpaid User"}',
    'authenticated',
    'authenticated'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '00000000-0000-0000-0000-000000000000',
    'starter@test.local',
    crypt('password123', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Starter User"}',
    'authenticated',
    'authenticated'
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '00000000-0000-0000-0000-000000000000',
    'pro@test.local',
    crypt('password123', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Pro User"}',
    'authenticated',
    'authenticated'
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '00000000-0000-0000-0000-000000000000',
    'enterprise@test.local',
    crypt('password123', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Enterprise User"}',
    'authenticated',
    'authenticated'
  );

-- Upgrade starter and pro users (unpaid plans were auto-created by trigger)
update public.user_plans
  set plan_tier = 'starter',
      requests_per_month = 500,
      total_requests = null
  where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

update public.user_plans
  set plan_tier = 'pro',
      requests_per_month = 2500,
      total_requests = null
  where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

update public.user_plans
  set plan_tier = 'business',
      requests_per_month = 5000,
      total_requests = null
  where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

-- Add some usage logs for the unpaid user (5 of 20 used)
insert into public.usage_logs (user_id, endpoint, created_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/parse', now() - interval '4 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/score', now() - interval '3 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/match', now() - interval '2 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/gaps',  now() - interval '1 day'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/parse', now() - interval '12 hours');

-- Add some usage logs for the starter user (3 this month)
insert into public.usage_logs (user_id, endpoint, created_at) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '/resume/parse', now() - interval '2 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '/resume/match', now() - interval '1 day'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '/resume/score', now() - interval '6 hours');
