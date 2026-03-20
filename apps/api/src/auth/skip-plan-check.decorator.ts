import { SetMetadata } from '@nestjs/common';

export const SKIP_PLAN_CHECK_KEY = 'skipPlanCheck';
export const SkipPlanCheck = () => SetMetadata(SKIP_PLAN_CHECK_KEY, true);
