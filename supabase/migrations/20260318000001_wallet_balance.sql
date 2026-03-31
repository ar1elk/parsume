-- ==========================================================================
-- Migration: Wallet balance for prepaid overage credits
-- Subscription users top up their wallet; overage requests deduct in real-time.
-- When balance hits 0, overage requests are blocked.
-- Starter pack and unpaid tiers have no wallet (always 0).
-- ==========================================================================

-- Add wallet balance column with non-negative constraint
ALTER TABLE public.user_plans
  ADD COLUMN wallet_balance numeric(12, 2) NOT NULL DEFAULT 0
  CONSTRAINT wallet_balance_non_negative CHECK (wallet_balance >= 0);

-- Add overage cost per request column (single source of truth for RPC + API)
-- NULL means no overage allowed (unpaid, starter_pack).
ALTER TABLE public.user_plans
  ADD COLUMN overage_cost_per_request numeric(12, 2) DEFAULT NULL;

COMMENT ON COLUMN public.user_plans.wallet_balance IS
  'Prepaid balance for overage requests. Deducted in real-time per overage request.';

COMMENT ON COLUMN public.user_plans.overage_cost_per_request IS
  'Per-request overage cost for this plan. NULL = no overage allowed.';

-- Set overage costs for existing subscription users
UPDATE public.user_plans SET overage_cost_per_request = 0.08 WHERE plan_tier = 'starter';
UPDATE public.user_plans SET overage_cost_per_request = 0.06 WHERE plan_tier = 'pro';
UPDATE public.user_plans SET overage_cost_per_request = 0.05 WHERE plan_tier = 'business';

-- Add is_overage flag to usage_logs for deterministic rollback refunds
ALTER TABLE public.usage_logs
  ADD COLUMN is_overage boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.usage_logs.is_overage IS
  'True if this request was an overage that deducted from the wallet.';

-- Drop the old 1-arg rollback_usage to prevent silent misrouting
DROP FUNCTION IF EXISTS public.rollback_usage(uuid);

-- ==========================================================================
-- Updated check_and_log_usage: handles overage with wallet deduction
-- Reads overage_cost_per_request from the user's plan row (no hardcoded costs).
-- Returns usage_logs row ID on success, NULL if quota/wallet exceeded.
-- ==========================================================================
CREATE OR REPLACE FUNCTION public.check_and_log_usage(
  p_user_id uuid,
  p_endpoint text
) RETURNS uuid AS $$
DECLARE
  v_plan public.user_plans%ROWTYPE;
  v_count bigint;
  v_log_id uuid;
  v_is_overage boolean := false;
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
      -- No overage allowed if cost is NULL
      IF v_plan.overage_cost_per_request IS NULL THEN
        RETURN NULL;
      END IF;

      -- Insufficient wallet balance
      IF v_plan.wallet_balance < v_plan.overage_cost_per_request THEN
        RETURN NULL;
      END IF;

      -- Deduct from wallet atomically
      UPDATE public.user_plans
      SET wallet_balance = wallet_balance - v_plan.overage_cost_per_request
      WHERE user_id = p_user_id;

      v_is_overage := true;
    END IF;
  END IF;

  -- Insert the usage log with overage flag
  INSERT INTO public.usage_logs (user_id, endpoint, is_overage)
  VALUES (p_user_id, p_endpoint, v_is_overage)
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ==========================================================================
-- Updated rollback_usage: refunds wallet if the rolled-back request was overage
-- Reads overage_cost_per_request from the user's plan row (no hardcoded costs).
-- ==========================================================================
CREATE OR REPLACE FUNCTION public.rollback_usage(
  p_log_id uuid,
  p_user_id uuid
) RETURNS void AS $$
DECLARE
  v_is_overage boolean;
  v_overage_cost numeric(12, 2);
BEGIN
  -- Check if the usage log was an overage request
  SELECT is_overage INTO v_is_overage
  FROM public.usage_logs
  WHERE id = p_log_id AND user_id = p_user_id;

  IF v_is_overage THEN
    -- Lock the plan row and read the overage cost
    SELECT overage_cost_per_request INTO v_overage_cost
    FROM public.user_plans
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF v_overage_cost IS NOT NULL THEN
      UPDATE public.user_plans
      SET wallet_balance = wallet_balance + v_overage_cost
      WHERE user_id = p_user_id;
    END IF;
  END IF;

  DELETE FROM public.usage_logs WHERE id = p_log_id AND user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Restrict to service_role only
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM public;
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_and_log_usage(uuid, text) FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM authenticated;
