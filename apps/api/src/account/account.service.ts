import { Inject, Injectable, Logger } from '@nestjs/common';
import { HttpException, HttpStatus } from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { ACCOUNT_DELETE_FAILED } from './account.constants';

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
  ) {}

  async deleteAccount(userId: string): Promise<void> {
    // TODO: Cancel active subscription via BillingService before deletion
    // when payment processor (Paddle) is integrated.

    // Supabase admin deleteUser cascades to all tables with
    // ON DELETE CASCADE (user_plans, usage_logs, api_keys)
    const { error } = await this.supabase.auth.admin.deleteUser(userId);

    if (error) {
      this.logger.error(
        `Failed to delete account for user ${userId}: ${error.message}`,
      );
      throw new HttpException(
        ACCOUNT_DELETE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    this.logger.log(`Account deleted for user ${userId}`);
  }
}
