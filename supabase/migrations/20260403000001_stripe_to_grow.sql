-- ==========================================================================
-- Migration: Replace Stripe billing columns with Grow (Meshulam) columns
-- Grow is the payment processor for Cheetah-Res.
-- ==========================================================================

-- -----------------------------------------------
-- 1. Drop Stripe indexes
-- -----------------------------------------------
DROP INDEX IF EXISTS idx_user_plans_stripe_customer;
DROP INDEX IF EXISTS idx_user_plans_stripe_subscription;

-- -----------------------------------------------
-- 2. Drop Stripe columns
-- -----------------------------------------------
ALTER TABLE public.user_plans DROP COLUMN IF EXISTS stripe_customer_id;
ALTER TABLE public.user_plans DROP COLUMN IF EXISTS stripe_subscription_id;

-- -----------------------------------------------
-- 3. Add Grow columns
-- -----------------------------------------------

-- Grow transaction ID from webhook (identifies recurring subscription or one-time charge)
ALTER TABLE public.user_plans ADD COLUMN grow_transaction_id text;

-- Grow transaction token (needed for updateDirectDebit, refundTransaction)
ALTER TABLE public.user_plans ADD COLUMN grow_transaction_token text;

-- Saved card token for one-click wallet top-ups via createTransactionWithToken
ALTER TABLE public.user_plans ADD COLUMN grow_card_token text;

-- Grow payment process ID for status queries via getPaymentProcessInfo
ALTER TABLE public.user_plans ADD COLUMN grow_process_id text;

-- Grow confirmation number (asmachta) from credit card company
ALTER TABLE public.user_plans ADD COLUMN grow_asmachta text;

-- Queued downgrade tier. NULL = no pending change.
-- When set, subscription_status = 'pending_downgrade' and tier switches
-- after current_period_end via daily cron job.
ALTER TABLE public.user_plans ADD COLUMN pending_plan_tier text DEFAULT NULL;

-- -----------------------------------------------
-- 4. Constraints
-- -----------------------------------------------
ALTER TABLE public.user_plans ADD CONSTRAINT user_plans_pending_tier_check
  CHECK (pending_plan_tier IS NULL OR pending_plan_tier IN ('unpaid', 'starter_pack', 'starter', 'pro', 'business'));

-- -----------------------------------------------
-- 5. Indexes for webhook and token lookups
-- -----------------------------------------------
CREATE INDEX idx_user_plans_grow_transaction_id
  ON public.user_plans (grow_transaction_id)
  WHERE grow_transaction_id IS NOT NULL;

CREATE INDEX idx_user_plans_grow_card_token
  ON public.user_plans (grow_card_token)
  WHERE grow_card_token IS NOT NULL;

-- -----------------------------------------------
-- 6. Atomic wallet balance top-up RPC
-- Prevents race conditions by using row-level locking.
-- Optionally updates the saved card token.
-- -----------------------------------------------
CREATE OR REPLACE FUNCTION public.add_wallet_balance(
  p_user_id uuid,
  p_amount numeric(12, 2),
  p_card_token text DEFAULT NULL
) RETURNS void AS $$
BEGIN
  UPDATE public.user_plans
  SET
    wallet_balance = wallet_balance + p_amount,
    grow_card_token = COALESCE(p_card_token, grow_card_token)
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Restrict to service_role only
REVOKE EXECUTE ON FUNCTION public.add_wallet_balance(uuid, numeric, text) FROM public;
REVOKE EXECUTE ON FUNCTION public.add_wallet_balance(uuid, numeric, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.add_wallet_balance(uuid, numeric, text) FROM authenticated;
