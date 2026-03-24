import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { SupabaseUser } from 'src/auth/auth.types';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { User } from 'src/auth/user.decorator';
import { PlanService } from 'src/plan/plan.service';
import { PlanTier } from 'src/plan/plan.types';
import { PURCHASE_REQUIRED_FOR_API_KEY } from './api-keys.constants';
import { ApiKeysService } from './api-keys.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('api-keys')
export class ApiKeysController {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly planService: PlanService,
  ) {}

  @Post()
  async create(@User() user: SupabaseUser, @Body() dto: CreateApiKeyDto) {
    const plan = await this.planService.getUserPlan(user.id);
    if (plan.plan_tier === (PlanTier.UNPAID as string)) {
      throw new ForbiddenException(PURCHASE_REQUIRED_FOR_API_KEY);
    }
    return this.apiKeysService.generateKey(user.id, dto.name);
  }

  @Get()
  async list(@User() user: SupabaseUser) {
    return this.apiKeysService.listKeys(user.id);
  }

  @Delete(':id')
  async revoke(@User() user: SupabaseUser, @Param('id') keyId: string) {
    await this.apiKeysService.revokeKey(user.id, keyId);
    return { message: 'API key revoked' };
  }
}
