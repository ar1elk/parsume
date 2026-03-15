import { PlanTier } from 'src/plan/plan.types';

export const STRIPE_CLIENT_TOKEN = 'STRIPE_CLIENT';

/**
 * Map plan tiers to Stripe Price IDs.
 * Replace these with actual IDs from the Stripe Dashboard.
 * Free tier has no Stripe price.
 */
export const STRIPE_PRICE_IDS: Record<PlanTier, string | null> = {
  [PlanTier.FREE]: null,
  [PlanTier.BASIC]: process.env.STRIPE_PRICE_BASIC ?? 'price_basic_placeholder',
  [PlanTier.PRO]: process.env.STRIPE_PRICE_PRO ?? 'price_pro_placeholder',
  [PlanTier.ENTERPRISE]:
    process.env.STRIPE_PRICE_ENTERPRISE ?? 'price_enterprise_placeholder',
};

export const SUBSCRIPTION_MODE = 'subscription' as const;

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
