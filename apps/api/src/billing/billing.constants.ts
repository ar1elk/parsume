import { PlanTier } from 'src/plan/plan.types';

export const STRIPE_CLIENT_TOKEN = 'STRIPE_CLIENT';

/**
 * Map plan tiers to Stripe Price IDs.
 * Replace these with actual IDs from the Stripe Dashboard (or Paddle, etc.).
 * Unpaid tier has no price.
 */
export const STRIPE_PRICE_IDS: Record<PlanTier, string | null> = {
  [PlanTier.UNPAID]: null,
  [PlanTier.STARTER_PACK]:
    process.env.STRIPE_PRICE_STARTER_PACK ?? 'price_starter_pack_placeholder',
  [PlanTier.STARTER]:
    process.env.STRIPE_PRICE_STARTER ?? 'price_starter_placeholder',
  [PlanTier.PRO]: process.env.STRIPE_PRICE_PRO ?? 'price_pro_placeholder',
  [PlanTier.BUSINESS]:
    process.env.STRIPE_PRICE_BUSINESS ?? 'price_business_placeholder',
};

/** Checkout mode for subscriptions. */
export const SUBSCRIPTION_MODE = 'subscription' as const;

/** Checkout mode for one-time purchases (starter pack). */
export const PAYMENT_MODE = 'payment' as const;

export const STRIPE_WEBHOOK_EVENTS = {
  CHECKOUT_COMPLETED: 'checkout.session.completed',
  SUBSCRIPTION_UPDATED: 'customer.subscription.updated',
  SUBSCRIPTION_DELETED: 'customer.subscription.deleted',
  INVOICE_PAYMENT_FAILED: 'invoice.payment_failed',
} as const;

export const SUBSCRIPTION_STATUS = {
  NONE: 'none',
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  CANCELLED: 'cancelled',
} as const;

export const CHECKOUT_SESSION_FAILED = 'Failed to create checkout session';
export const PORTAL_SESSION_FAILED = 'Failed to create portal session';
export const STRIPE_CUSTOMER_LOOKUP_FAILED =
  'Failed to look up Stripe customer';
export const WEBHOOK_SIGNATURE_INVALID = 'Invalid webhook signature';
export const INVALID_PLAN_TIER = 'Invalid plan tier for checkout';
