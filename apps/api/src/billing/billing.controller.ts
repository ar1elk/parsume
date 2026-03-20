import { Controller } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';

/**
 * Placeholder billing controller.
 * Payment processor has not been decided yet — no endpoints exposed.
 */
@ApiExcludeController()
@SkipPlanCheck()
@Controller('billing')
export class BillingController {}
