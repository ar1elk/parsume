import { PLANS, PLAN_TIERS } from '@/lib/plans';

export const USAGE_FULL_PERCENT = 100;
export const CHECKOUT_SUCCESS_PARAM = 'success';
export const API_KEYS_CHANNEL_NAME = 'api_keys_channel';
export const USAGE_REALTIME_CHANNEL = 'usage_realtime';
export const USAGE_ROLLBACK_CHANNEL = 'usage_rollback';
export const USAGE_ROLLBACK_EVENT = 'usage_rollback';
export const USAGE_LOGS_TABLE = 'usage_logs';
// TODO: Moving away from the public schema is a future PR.
export const SUPABASE_SCHEMA = 'public';

export const PLAN_DISPLAY_NAMES: Record<string, string> = Object.fromEntries(
  PLANS.map((plan) => [plan.tier, plan.name]),
);

export const SUBSCRIPTION_TIERS: Set<string> = new Set([
  PLAN_TIERS.STARTER,
  PLAN_TIERS.PRO,
  PLAN_TIERS.BUSINESS,
]);

export const TOP_UP_MIN_REQUESTS = 1;
export const TOP_UP_MAX_REQUESTS = 10_000;
export const TOP_UP_STEP = 10;
export const TOP_UP_FORM_ID = 'top-up-wallet-form';
