-- Polar billing migration:
--   1. Rename stripe_* columns on parsume.user_plans to polar_*.
--      The columns existed for the previous (removed) Stripe integration.
--   2. Add parsume.polar_webhook_events for webhook delivery idempotency.

alter table parsume.user_plans rename column stripe_customer_id to polar_customer_id;
alter table parsume.user_plans rename column stripe_subscription_id to polar_subscription_id;

-- Rename indexes + unique constraints for consistency.
alter index parsume.idx_user_plans_stripe_customer rename to idx_user_plans_polar_customer;
alter index parsume.idx_user_plans_stripe_subscription rename to idx_user_plans_polar_subscription;
alter index parsume.user_plans_stripe_customer_id_key rename to user_plans_polar_customer_id_key;
alter index parsume.user_plans_stripe_subscription_id_key rename to user_plans_polar_subscription_id_key;

create table if not exists parsume.polar_webhook_events (
  webhook_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

alter table parsume.polar_webhook_events enable row level security;

-- service_role bypasses RLS, so no policies are needed.
-- authenticated/anon must not read this table — it carries no user data
-- but we deny by default to keep the surface minimal.
revoke all on table parsume.polar_webhook_events from public, anon, authenticated;
grant all on table parsume.polar_webhook_events to service_role;

comment on table parsume.polar_webhook_events is
  'Idempotency log for Polar webhook deliveries (Standard Webhooks webhook-id header).';
