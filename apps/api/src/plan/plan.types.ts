export enum PlanTier {
  FREE = 'free',
  BASIC = 'basic',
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
    totalRequests: 20,
  },
  [PlanTier.BASIC]: {
    requestsPerMonth: 500,
    totalRequests: null,
  },
  [PlanTier.PRO]: {
    requestsPerMonth: 2000,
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
 *
 * Worst-case per-request cost:
 *   Input:  10,455 tokens → $0.0105
 *   Output:  4,096 tokens → $0.0205
 *   Total: ~$0.031/req
 *
 * Realistic average per-request cost: ~$0.012/req
 *
 * Update these values when plan prices or AI model costs change.
 */
export interface PlanPricing {
  pricePerMonth: number;
  maxAiCostPerMonth: number;
  avgAiCostPerMonth: number;
  worstCaseMarginPercent: number;
  avgCaseMarginPercent: number;
}

export const WORST_CASE_COST_PER_REQUEST = 0.031;
export const AVG_COST_PER_REQUEST = 0.012;

export const PLAN_PRICING: Record<PlanTier, PlanPricing> = {
  [PlanTier.FREE]: {
    pricePerMonth: 0,
    maxAiCostPerMonth: 0.62, // 20 lifetime requests × $0.031/req (one-time CAC)
    avgAiCostPerMonth: 0.24, // 20 × $0.012/req
    worstCaseMarginPercent: -100,
    avgCaseMarginPercent: -100,
  },
  [PlanTier.BASIC]: {
    pricePerMonth: 29,
    maxAiCostPerMonth: 15.5, // 500 × $0.031/req
    avgAiCostPerMonth: 6, // 500 × $0.012/req
    worstCaseMarginPercent: 46.6, // (29 - 15.5) / 29 × 100
    avgCaseMarginPercent: 79.3, // (29 - 6) / 29 × 100
  },
  [PlanTier.PRO]: {
    pricePerMonth: 69,
    maxAiCostPerMonth: 62, // 2000 × $0.031/req
    avgAiCostPerMonth: 24, // 2000 × $0.012/req
    worstCaseMarginPercent: 10.1, // (69 - 62) / 69 × 100
    avgCaseMarginPercent: 65.2, // (69 - 24) / 69 × 100
  },
  [PlanTier.ENTERPRISE]: {
    pricePerMonth: 199,
    maxAiCostPerMonth: 155, // 5000 × $0.031/req
    avgAiCostPerMonth: 60, // 5000 × $0.012/req
    worstCaseMarginPercent: 22.1, // (199 - 155) / 199 × 100
    avgCaseMarginPercent: 69.8, // (199 - 60) / 199 × 100
  },
};

import type { Database } from 'src/types/database.types';

export type UserPlanRow = Database['public']['Tables']['user_plans']['Row'];
export type UserPlanInsert =
  Database['public']['Tables']['user_plans']['Insert'];
export type UsageLogRow = Database['public']['Tables']['usage_logs']['Row'];
