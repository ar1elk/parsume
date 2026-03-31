import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { SupabaseUser } from 'src/auth/auth.types';
import { JwtOnlyGuard } from 'src/auth/jwt-only.guard';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { User } from 'src/auth/user.decorator';
import { AccountService } from './account.service';
import {
  ACCOUNT_DELETED,
  ACCOUNT_DELETE_THROTTLE_LIMIT,
  ACCOUNT_DELETE_THROTTLE_TTL_MS,
  EMAIL_REQUIRED_FOR_DELETION,
} from './account.constants';
import { DeleteAccountDto } from './dto/delete-account.dto';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Delete()
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtOnlyGuard)
  @Throttle({
    default: {
      ttl: ACCOUNT_DELETE_THROTTLE_TTL_MS,
      limit: ACCOUNT_DELETE_THROTTLE_LIMIT,
    },
  })
  async deleteAccount(
    @User() user: SupabaseUser,
    @Body() dto: DeleteAccountDto,
  ) {
    if (!user.email) {
      throw new BadRequestException(EMAIL_REQUIRED_FOR_DELETION);
    }

    await this.accountService.deleteAccount(user.id, user.email, dto.password);
    return { message: ACCOUNT_DELETED };
  }
}
