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
  id, instance_id, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  aud, role,
  confirmation_token, recovery_token,
  email_change, email_change_token_new, email_change_token_current,
  reauthentication_token
) values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '00000000-0000-0000-0000-000000000000',
    'unpaid@example.com',
    crypt('password123', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Unpaid User"}',
    'authenticated', 'authenticated',
    '', '', '', '', '', ''
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '00000000-0000-0000-0000-000000000000',
    'starter@example.com',
    crypt('password123', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Starter User"}',
    'authenticated', 'authenticated',
    '', '', '', '', '', ''
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '00000000-0000-0000-0000-000000000000',
    'pro@example.com',
    crypt('password123', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Pro User"}',
    'authenticated', 'authenticated',
    '', '', '', '', '', ''
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '00000000-0000-0000-0000-000000000000',
    'enterprise@example.com',
    crypt('password123', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Enterprise User"}',
    'authenticated', 'authenticated',
    '', '', '', '', '', ''
  );

-- Create identity records (required by GoTrue for authentication)
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at) values
  (gen_random_uuid(), 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'unpaid@example.com',
   jsonb_build_object('sub', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'email', 'unpaid@example.com'),
   'email', now(), now(), now()),
  (gen_random_uuid(), 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'starter@example.com',
   jsonb_build_object('sub', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'email', 'starter@example.com'),
   'email', now(), now(), now()),
  (gen_random_uuid(), 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'pro@example.com',
   jsonb_build_object('sub', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'email', 'pro@example.com'),
   'email', now(), now(), now()),
  (gen_random_uuid(), 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'enterprise@example.com',
   jsonb_build_object('sub', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'email', 'enterprise@example.com'),
   'email', now(), now(), now());

-- Create starter_pack test user
insert into auth.users (
  id, instance_id, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  aud, role,
  confirmation_token, recovery_token,
  email_change, email_change_token_new, email_change_token_current,
  reauthentication_token
) values (
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  '00000000-0000-0000-0000-000000000000',
  'starterpack@example.com',
  crypt('password123', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}',
  '{"name":"Starter Pack User"}',
  'authenticated', 'authenticated',
  '', '', '', '', '', ''
);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at) values
  (gen_random_uuid(), 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'starterpack@example.com',
   jsonb_build_object('sub', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'email', 'starterpack@example.com'),
   'email', now(), now(), now());

-- Upgrade users from unpaid (auto-created by trigger) to their test tiers
update parsume.user_plans
  set plan_tier = 'starter_pack',
      requests_per_month = 0,
      total_requests = 50
  where user_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';

-- Upgrade starter and pro users (unpaid plans were auto-created by trigger)
update parsume.user_plans
  set plan_tier = 'starter',
      requests_per_month = 500,
      total_requests = null,
      overage_cost_per_request = 0.08
  where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

update parsume.user_plans
  set plan_tier = 'pro',
      requests_per_month = 2000,
      total_requests = null,
      overage_cost_per_request = 0.06
  where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

update parsume.user_plans
  set plan_tier = 'business',
      requests_per_month = 6000,
      total_requests = null,
      overage_cost_per_request = 0.05
  where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

-- Add some usage logs for the unpaid user (testing — unpaid users can't actually make requests)
insert into parsume.usage_logs (user_id, endpoint, created_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/parse', now() - interval '4 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/score', now() - interval '3 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/match', now() - interval '2 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/gaps',  now() - interval '1 day'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '/resume/parse', now() - interval '12 hours');

-- Add some usage logs for the starter user (3 this month)
insert into parsume.usage_logs (user_id, endpoint, created_at) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '/resume/parse', now() - interval '2 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '/resume/match', now() - interval '1 day'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '/resume/score', now() - interval '6 hours');
