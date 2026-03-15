import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';
import { PlanTier } from 'src/plan/plan.types';

const PURCHASABLE_TIERS = [
  PlanTier.STARTER_PACK,
  PlanTier.STARTER,
  PlanTier.PRO,
  PlanTier.BUSINESS,
];

export class CreateCheckoutDto {
  @ApiProperty({
    description: 'The plan tier to purchase',
    enum: PURCHASABLE_TIERS,
    example: PlanTier.STARTER,
  })
  @IsString()
  @IsIn(PURCHASABLE_TIERS)
  planTier: string;
}
