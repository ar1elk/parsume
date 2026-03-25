import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { SupabaseUser } from 'src/auth/auth.types';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { User } from 'src/auth/user.decorator';
import { ApiKeysService } from './api-keys.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { PaidPlanGuard } from './paid-plan.guard';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Post()
  @UseGuards(PaidPlanGuard)
  async create(@User() user: SupabaseUser, @Body() dto: CreateApiKeyDto) {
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
