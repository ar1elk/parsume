import { Controller, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { SupabaseUser } from 'src/auth/auth.types';
import { SkipPlanCheck } from 'src/auth/skip-plan-check.decorator';
import { User } from 'src/auth/user.decorator';
import { AccountService } from './account.service';
import { ACCOUNT_DELETED } from './account.constants';

@ApiExcludeController()
@SkipPlanCheck()
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Delete()
  @HttpCode(HttpStatus.OK)
  async deleteAccount(@User() user: SupabaseUser) {
    await this.accountService.deleteAccount(user.id);
    return { message: ACCOUNT_DELETED };
  }
}
