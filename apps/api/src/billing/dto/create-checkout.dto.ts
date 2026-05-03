import { IsEnum } from 'class-validator';
import { PlanTier } from '../../plan/plan.types';

const CHECKOUTABLE_TIERS = [
  PlanTier.STARTER_PACK,
  PlanTier.STARTER,
  PlanTier.PRO,
  PlanTier.BUSINESS,
] as const;

export class CreateCheckoutDto {
  @IsEnum(CHECKOUTABLE_TIERS)
  planTier!: (typeof CHECKOUTABLE_TIERS)[number];
}
