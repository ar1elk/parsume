-- ==========================================================================
-- Migration: Pricing overhaul — free tier → pay-first model
-- Old tiers: free, basic, pro, enterprise
-- New tiers: unpaid, starter_pack, starter, pro, business
-- ==========================================================================

-- -----------------------------------------------
-- 1. Drop old constraint FIRST, then migrate rows, then add new constraint
-- -----------------------------------------------
ALTER TABLE public.user_plans DROP CONSTRAINT IF EXISTS user_plans_plan_tier_check;

UPDATE public.user_plans SET plan_tier = 'unpaid', total_requests = 0 WHERE plan_tier = 'free';
UPDATE public.user_plans SET plan_tier = 'starter' WHERE plan_tier = 'basic';
UPDATE public.user_plans SET plan_tier = 'business' WHERE plan_tier = 'enterprise';

-- Update request limits for renamed/adjusted tiers
UPDATE public.user_plans SET requests_per_month = 2500 WHERE plan_tier = 'pro';
UPDATE public.user_plans SET requests_per_month = 7000 WHERE plan_tier = 'business';

ALTER TABLE public.user_plans ADD CONSTRAINT user_plans_plan_tier_check
  CHECK (plan_tier IN ('unpaid', 'starter_pack', 'starter', 'pro', 'business'));

-- -----------------------------------------------
-- 3. Update handle_new_user trigger: unpaid with 0 requests
-- -----------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_plans (user_id, plan_tier, requests_per_month, total_requests)
  VALUES (new.id, 'unpaid', 0, 0);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;

-- -----------------------------------------------
-- 4. Update check_and_log_usage RPC:
--    - Reject 'unpaid' immediately
--    - Hard-cap 'starter_pack' at total_requests
--    - Subscription tiers: always allow (overage billed, not blocked)
-- -----------------------------------------------
CREATE OR REPLACE FUNCTION public.check_and_log_usage(
  p_user_id uuid,
  p_endpoint text
) RETURNS uuid AS $$
DECLARE
  v_plan public.user_plans%rowtype;
  v_count bigint;
  v_log_id uuid;
BEGIN
  SELECT * INTO v_plan
  FROM public.user_plans
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_plan IS NULL THEN RETURN NULL; END IF;

  -- Unpaid users: no access
  IF v_plan.plan_tier = 'unpaid' THEN RETURN NULL; END IF;

  -- Starter pack: hard cap at total_requests (lifetime)
  IF v_plan.plan_tier = 'starter_pack' THEN
    SELECT count(*) INTO v_count
    FROM public.usage_logs
    WHERE user_id = p_user_id;

    IF v_count >= v_plan.total_requests THEN
      RETURN NULL;
    END IF;
  END IF;

  -- Subscription tiers (starter, pro, business): always allow through.
  -- Overage is billed, not blocked. Usage is still logged for tracking.

  INSERT INTO public.usage_logs (user_id, endpoint)
  VALUES (p_user_id, p_endpoint)
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM public;
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM authenticated;

-- -----------------------------------------------
-- 5. Add starter_pack test user
-- -----------------------------------------------
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, confirmation_token, raw_app_meta_data, raw_user_meta_data, is_super_admin)
VALUES (
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'starterpack@test.local',
  crypt('password123', gen_salt('bf')),
  now(),
  now(),
  now(),
  '',
  '{"provider":"email","providers":["email"]}',
  '{}',
  false
) ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
VALUES (
  gen_random_uuid(),
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  'starterpack@test.local',
  jsonb_build_object('sub', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'email', 'starterpack@test.local'),
  'email',
  now(),
  now(),
  now()
) ON CONFLICT DO NOTHING;

INSERT INTO public.user_plans (user_id, plan_tier, requests_per_month, total_requests)
VALUES ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'starter_pack', 0, 50)
ON CONFLICT (user_id) DO NOTHING;
