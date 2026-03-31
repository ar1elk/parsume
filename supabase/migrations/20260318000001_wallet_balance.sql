-- Add wallet balance column for prepaid overage credits.
-- Subscription users top up their wallet; overage requests deduct in real-time.
-- When balance hits 0, overage requests are blocked.
-- Starter pack and unpaid tiers have no wallet (always 0).

ALTER TABLE public.user_plans
  ADD COLUMN wallet_balance numeric(10, 4) NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.user_plans.wallet_balance IS
  'Prepaid balance for overage requests. Deducted in real-time per overage request.';

-- Update check_and_log_usage to handle overage with wallet deduction.
-- Subscription tiers: if monthly quota exceeded, deduct from wallet.
-- Returns usage_logs row ID on success, NULL if quota/wallet exceeded.
CREATE OR REPLACE FUNCTION public.check_and_log_usage(
  p_user_id uuid,
  p_endpoint text
) RETURNS uuid AS $$
DECLARE
  v_plan public.user_plans%ROWTYPE;
  v_count bigint;
  v_log_id uuid;
  v_overage_cost numeric(10, 4);
BEGIN
  -- Lock the user's plan row to prevent concurrent reads
  SELECT * INTO v_plan
  FROM public.user_plans
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_plan IS NULL THEN
    RETURN NULL;
  END IF;

  IF v_plan.total_requests IS NOT NULL THEN
    -- Starter pack / unpaid: check lifetime count (no overage allowed)
    SELECT count(*) INTO v_count
    FROM public.usage_logs
    WHERE user_id = p_user_id;

    IF v_count >= v_plan.total_requests THEN
      RETURN NULL;
    END IF;
  ELSE
    -- Subscription tier: check monthly count
    SELECT count(*) INTO v_count
    FROM public.usage_logs
    WHERE user_id = p_user_id
      AND created_at >= date_trunc('month', now() AT TIME ZONE 'utc');

    IF v_count >= v_plan.requests_per_month THEN
      -- Quota exceeded — attempt overage via wallet
      -- Determine per-request overage cost by tier
      v_overage_cost := CASE v_plan.plan_tier
        WHEN 'starter'  THEN 0.08
        WHEN 'pro'      THEN 0.06
        WHEN 'business'  THEN 0.05
        ELSE NULL
      END;

      -- No overage allowed for this tier
      IF v_overage_cost IS NULL THEN
        RETURN NULL;
      END IF;

      -- Insufficient wallet balance
      IF v_plan.wallet_balance < v_overage_cost THEN
        RETURN NULL;
      END IF;

      -- Deduct from wallet atomically
      UPDATE public.user_plans
      SET wallet_balance = wallet_balance - v_overage_cost
      WHERE user_id = p_user_id;
    END IF;
  END IF;

  -- Insert the usage log and return its ID
  INSERT INTO public.usage_logs (user_id, endpoint)
  VALUES (p_user_id, p_endpoint)
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Update rollback_usage to refund wallet on failed overage requests.
CREATE OR REPLACE FUNCTION public.rollback_usage(
  p_log_id uuid,
  p_user_id uuid
) RETURNS void AS $$
DECLARE
  v_plan public.user_plans%ROWTYPE;
  v_count bigint;
  v_overage_cost numeric(10, 4);
BEGIN
  -- Check if this was an overage request that needs wallet refund
  SELECT * INTO v_plan
  FROM public.user_plans
  WHERE user_id = p_user_id;

  IF v_plan IS NOT NULL AND v_plan.total_requests IS NULL THEN
    -- Subscription tier: check if usage exceeds monthly limit (= was overage)
    SELECT count(*) INTO v_count
    FROM public.usage_logs
    WHERE user_id = p_user_id
      AND created_at >= date_trunc('month', now() AT TIME ZONE 'utc');

    IF v_count > v_plan.requests_per_month THEN
      v_overage_cost := CASE v_plan.plan_tier
        WHEN 'starter'  THEN 0.08
        WHEN 'pro'      THEN 0.06
        WHEN 'business'  THEN 0.05
        ELSE NULL
      END;

      IF v_overage_cost IS NOT NULL THEN
        UPDATE public.user_plans
        SET wallet_balance = wallet_balance + v_overage_cost
        WHERE user_id = p_user_id;
      END IF;
    END IF;
  END IF;

  DELETE FROM public.usage_logs WHERE id = p_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Restrict to service_role only
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM public;
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM authenticated;
