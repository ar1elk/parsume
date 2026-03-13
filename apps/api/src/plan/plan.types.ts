export enum PlanTier {
  FREE = 'free',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

export interface PlanLimits {
  requestsPerMonth: number;
  totalRequests: number | null;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  [PlanTier.FREE]: {
    requestsPerMonth: 0,
    totalRequests: 10,
  },
  [PlanTier.PRO]: {
    requestsPerMonth: 500,
    totalRequests: null,
  },
  [PlanTier.ENTERPRISE]: {
    requestsPerMonth: 5000,
    totalRequests: null,
  },
};

/**
 * Pricing & cost audit trail.
 * Model: claude-haiku-4-5-20251001
 * Anthropic pricing: Input $1.00/MTok, Output $5.00/MTok
 * Worst-case per-request cost (with MAX_RESUME_TEXT_LENGTH cap): ~$0.024
 *
 * Update these values when plan prices or AI model costs change.
 */
export interface PlanPricing {
  pricePerMonth: number;
  maxAiCostPerMonth: number;
  marginPercent: number;
}

export const PLAN_PRICING: Record<PlanTier, PlanPricing> = {
  [PlanTier.FREE]: {
    pricePerMonth: 0,
    maxAiCostPerMonth: 0.24, // 10 lifetime requests * $0.024/req (one-time CAC)
    marginPercent: -100,
  },
  [PlanTier.PRO]: {
    pricePerMonth: 29, // TODO: confirm actual Stripe price
    maxAiCostPerMonth: 12, // 500 * $0.024/req
    marginPercent: 58.6, // (29 - 12) / 29 * 100
  },
  [PlanTier.ENTERPRISE]: {
    pricePerMonth: 299, // TODO: confirm actual Stripe price
    maxAiCostPerMonth: 120, // 5000 * $0.024/req
    marginPercent: 59.9, // (299 - 120) / 299 * 100
  },
};

export interface UserPlan {
  user_id: string;
  plan_tier: PlanTier;
  requests_per_month: number;
  total_requests: number | null;
}

export interface UsageLog {
  user_id: string;
  endpoint: string;
  created_at: string;
}
