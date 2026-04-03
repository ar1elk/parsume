import { IsEnum } from 'class-validator';
import { PlanTier } from 'src/plan/plan.types';

export class RequestDowngradeDto {
  @IsEnum(PlanTier)
  targetTier!: PlanTier;
}
