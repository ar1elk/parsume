import { IsEnum } from 'class-validator';
import { PlanTier } from 'src/plan/plan.types';

export class CreateCheckoutDto {
  @IsEnum(PlanTier)
  planTier!: PlanTier;
}
