import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';
import { PlanTier } from 'src/plan/plan.types';

const PAID_TIERS = [PlanTier.BASIC, PlanTier.PRO, PlanTier.ENTERPRISE];

export class CreateCheckoutDto {
  @ApiProperty({
    description: 'The plan tier to subscribe to',
    enum: PAID_TIERS,
    example: PlanTier.BASIC,
  })
  @IsString()
  @IsIn(PAID_TIERS)
  planTier: string;
}
