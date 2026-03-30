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
import {
  ACCOUNT_DELETE_FAILED,
  AUDIT_LOG_TABLE,
  INVALID_PASSWORD,
  PLAN_TIER_COLUMN,
  USER_PLANS_TABLE,
} from './account.constants';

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

    // Record the plan tier before deletion (for audit trail)
    const { data: plan } = await this.supabase
      .from(USER_PLANS_TABLE)
      .select(PLAN_TIER_COLUMN)
      .eq('user_id', userId)
      .single();

    // Write audit record before deleting (GDPR compliance).
    // Not linked via FK — the user row is about to be deleted.
    await this.supabase.from(AUDIT_LOG_TABLE).insert({
      user_id: userId,
      email,
      plan_tier: plan?.plan_tier ?? 'unknown',
    });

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
  }
}
