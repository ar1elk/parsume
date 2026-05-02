import { PlanTier } from '../plan/plan.types';

/**
 * Plan tiers that can be purchased via Polar checkout.
 * UNPAID is excluded (no purchase needed) — STARTER_PACK is one-time;
 * STARTER/PRO/BUSINESS are recurring monthly. All four are valid checkout targets.
 */
export type CheckoutablePlanTier = Exclude<PlanTier, PlanTier.UNPAID>;

export interface PolarProductIds {
  readonly [PlanTier.STARTER_PACK]: string;
  readonly [PlanTier.STARTER]: string;
  readonly [PlanTier.PRO]: string;
  readonly [PlanTier.BUSINESS]: string;
}

export interface CheckoutSessionResponse {
  url: string;
}

export interface PortalSessionResponse {
  url: string;
}
