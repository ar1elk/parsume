import { ConfigService } from '@nestjs/config';
import { POLAR_PRODUCT_IDS_TOKEN } from '../consts';
import { PlanTier } from '../plan/plan.types';
import type { PolarProductIds } from './billing.types';

export const polarProductIdsProvider = {
  provide: POLAR_PRODUCT_IDS_TOKEN,
  useFactory: (config: ConfigService): PolarProductIds => ({
    [PlanTier.STARTER_PACK]: config.get<string>(
      'POLAR_PRODUCT_STARTER_PACK',
    ) as string,
    [PlanTier.STARTER]: config.get<string>('POLAR_PRODUCT_STARTER') as string,
    [PlanTier.PRO]: config.get<string>('POLAR_PRODUCT_PRO') as string,
    [PlanTier.BUSINESS]: config.get<string>('POLAR_PRODUCT_BUSINESS') as string,
  }),
  inject: [ConfigService],
};
