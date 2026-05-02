/**
 * Billing constants for Polar integration.
 * Polar.sh is the merchant of record — it handles VAT/sales tax + chargebacks.
 */

// User-facing message constants
export const CHECKOUT_FAILED = 'Failed to create checkout session.';
export const PORTAL_FAILED = 'Failed to create billing portal session.';
export const TOP_UP_NOT_AVAILABLE =
  'Wallet top-ups are not available yet. Upgrade to a paid plan to continue.';
export const INVALID_PLAN_TIER = 'Invalid plan tier for checkout.';

// Webhook handling
export const WEBHOOK_INVALID_SIGNATURE = 'Invalid webhook signature.';
export const WEBHOOK_HANDLER_FAILED = 'Webhook handler failed.';
export const WEBHOOK_MISSING_EXTERNAL_ID =
  'Webhook event is missing external customer id.';

// Wallet top-up bounds — retained for Phase 3 (overage support).
export const WALLET_TOP_UP_MIN_REQUESTS = 1;
export const WALLET_TOP_UP_MAX_REQUESTS = 10_000;

// Polar checkout URL params for redirects
export const CHECKOUT_SUCCESS_QUERY = 'checkout=success';
export const CHECKOUT_CANCELLED_QUERY = 'checkout=cancelled';

// Webhook event names we handle
export const POLAR_EVENT_ORDER_PAID = 'order.paid';
export const POLAR_EVENT_ORDER_REFUNDED = 'order.refunded';
export const POLAR_EVENT_SUBSCRIPTION_CREATED = 'subscription.created';
export const POLAR_EVENT_SUBSCRIPTION_ACTIVE = 'subscription.active';
export const POLAR_EVENT_SUBSCRIPTION_UPDATED = 'subscription.updated';
export const POLAR_EVENT_SUBSCRIPTION_CANCELED = 'subscription.canceled';
export const POLAR_EVENT_SUBSCRIPTION_REVOKED = 'subscription.revoked';
export const POLAR_EVENT_SUBSCRIPTION_UNCANCELED = 'subscription.uncanceled';

// Order metadata keys we set/read
export const METADATA_USER_ID = 'user_id';
export const METADATA_PLAN_TIER = 'plan_tier';

// Default API key name on starter pack auto-provisioning
export const DEFAULT_API_KEY_NAME = 'Default';
