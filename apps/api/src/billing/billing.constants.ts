import { PlanTier } from 'src/plan/plan.types';

// ── Wallet Top-Up ──────────────────────────────────────

export const WALLET_TOP_UP_MIN_REQUESTS = 1;
export const WALLET_TOP_UP_MAX_REQUESTS = 10_000;

// ── Grow Custom Field Keys ─────────────────────────────
// cField1-9 are passed through Grow's payment flow and returned in webhooks.

export const CFIELD_USER_ID = 'cField1';
export const CFIELD_PLAN_TIER = 'cField2';
export const CFIELD_PAYMENT_PURPOSE = 'cField3';
export const CFIELD_REQUEST_COUNT = 'cField4';
export const CFIELD_REMAINING_DAYS = 'cField5';

// ── Plan Prices (USD) ──────────────────────────────────

export const PLAN_PRICES: Record<string, number> = {
  [PlanTier.STARTER_PACK]: 5,
  [PlanTier.STARTER]: 29,
  [PlanTier.PRO]: 79,
  [PlanTier.BUSINESS]: 199,
};

// ── Subscription Status ────────────────────────────────

export const SUBSCRIPTION_ACTIVE = 'active';
export const SUBSCRIPTION_CANCELED = 'canceled';
export const SUBSCRIPTION_PENDING_DOWNGRADE = 'pending_downgrade';
export const SUBSCRIPTION_NONE = 'none';

// ── Billing Period ─────────────────────────────────────

export const BILLING_PERIOD_DAYS = 30;
export const MS_PER_DAY = 86_400_000;

// ── Purchasable / Subscription Tier Sets ───────────────

export const PURCHASABLE_TIERS = new Set<string>([
  PlanTier.STARTER_PACK,
  PlanTier.STARTER,
  PlanTier.PRO,
  PlanTier.BUSINESS,
]);

export const SUBSCRIPTION_TIERS = new Set<string>([
  PlanTier.STARTER,
  PlanTier.PRO,
  PlanTier.BUSINESS,
]);

// ── Tier Ordering (for upgrade/downgrade validation) ───

export const TIER_ORDER: string[] = [
  PlanTier.UNPAID,
  PlanTier.STARTER_PACK,
  PlanTier.STARTER,
  PlanTier.PRO,
  PlanTier.BUSINESS,
];

// ── Proration ──────────────────────────────────────────

export const PRORATION_DECIMAL_PLACES = 2;

/** Minimum charge for prorated upgrades. If net < this, charge full price. */
export const MIN_CHECKOUT_SUM = 1;

// ── Error Messages ─────────────────────────────────────

export const GROW_API_FAILED =
  'Payment processor request failed. Please try again later.';
export const GROW_WEBHOOK_INVALID = 'Invalid webhook payload';
export const INVALID_PLAN_FOR_CHECKOUT =
  'Invalid plan tier for checkout. Choose a valid plan.';
export const ALREADY_ON_PLAN = 'You are already on this plan.';
export const NO_ACTIVE_SUBSCRIPTION =
  'No active subscription to cancel or modify.';
export const CANNOT_DOWNGRADE_STARTER_PACK =
  'Cannot downgrade to Starter Pack from a subscription.';
export const NOT_A_SUBSCRIPTION_TIER =
  'Wallet top-up is only available for subscription tiers.';
export const GROW_NOT_CONFIGURED =
  'Payment processing is not configured. Contact support.';
export const WEBHOOK_VERIFICATION_FAILED =
  'Webhook verification failed — payment could not be confirmed with Grow.';
export const CHECKOUT_WEBHOOK_FAILED = 'Failed to process checkout webhook';

/** Grow status code indicating a successful/paid transaction. */
export const GROW_PAID_STATUS_CODE = '2';

/** Grow API response status for successful verification calls. */
export const GROW_VERIFICATION_SUCCESS = 1;
export const DOWNGRADE_MUST_BE_LOWER =
  'Downgrade target must be a lower tier than your current plan.';

// ── URL Paths ──────────────────────────────────────────

export const BILLING_PAGE_PATH = '/dashboard/billing';
export const CHECKOUT_SUCCESS_QUERY = '?checkout=success';
export const DASHBOARD_PATH = '/dashboard';
export const WEBHOOK_PATH = '/billing/webhook/grow';

// ── Grow Payment Descriptions ──────────────────────────

export const CHECKOUT_DESCRIPTION_PREFIX = 'Cheetah-Res';
export const WALLET_TOP_UP_DESCRIPTION = 'Cheetah-Res Wallet Top-Up';

// ── Default Grow Page Field Values ─────────────────────
// Grow requires fullName and phone for all payment processes.
// For API-initiated payments, we use placeholder values since
// the user fills in real details on Grow's hosted payment page.

export const DEFAULT_FULL_NAME = 'API Customer';
export const DEFAULT_PHONE = '0500000000';
