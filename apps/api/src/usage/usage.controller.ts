import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { User } from 'src/auth/user.decorator';
import type { SupabaseUser } from 'src/auth/auth.types';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { UsageService } from './usage.service';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('usage')
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get()
  async getUsage(@User() user: SupabaseUser) {
    return this.usageService.getUsage(user.id);
  }
}
