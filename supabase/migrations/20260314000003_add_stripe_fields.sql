-- Add Stripe billing fields to user_plans
ALTER TABLE public.user_plans
  ADD COLUMN stripe_customer_id text UNIQUE,
  ADD COLUMN stripe_subscription_id text UNIQUE,
  ADD COLUMN subscription_status text NOT NULL DEFAULT 'none',
  ADD COLUMN current_period_start timestamptz,
  ADD COLUMN current_period_end timestamptz;

-- Index for looking up plans by Stripe customer ID (webhook lookups)
CREATE INDEX idx_user_plans_stripe_customer ON public.user_plans(stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

-- Index for looking up plans by Stripe subscription ID (webhook lookups)
CREATE INDEX idx_user_plans_stripe_subscription ON public.user_plans(stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL;
