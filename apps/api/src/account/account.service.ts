import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { ACCOUNT_DELETE_FAILED, INVALID_PASSWORD } from './account.constants';

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
  ) {}

  async deleteAccount(
    userId: string,
    email: string,
    password: string,
  ): Promise<void> {
    // Re-authenticate: verify the user's password before proceeding.
    // signInWithPassword sets a session on the shared client, so we must
    // sign out immediately after to avoid polluting other requests.
    const { error: authError } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });

    // Always clear the session to prevent polluting the shared client
    await this.supabase.auth.signOut();

    if (authError) {
      throw new UnauthorizedException(INVALID_PASSWORD);
    }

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
