import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { BillingService } from 'src/billing/billing.service';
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
  private readonly supabaseUrl: string;
  private readonly supabaseAnonKey: string;

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
    private readonly config: ConfigService,
    private readonly billingService: BillingService,
  ) {
    this.supabaseUrl = this.config.get<string>('SUPABASE_URL') as string;
    this.supabaseAnonKey = this.config.get<string>(
      'SUPABASE_ANON_KEY',
    ) as string;
  }

  async deleteAccount(
    userId: string,
    email: string,
    password: string,
  ): Promise<void> {
    // Re-authenticate with a throwaway client to avoid polluting
    // the shared service-role client's session (race condition safe).
    const throwawayClient = createClient(
      this.supabaseUrl,
      this.supabaseAnonKey,
    );
    const { error: authError } = await throwawayClient.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      throw new UnauthorizedException(INVALID_PASSWORD);
    }

    // Record the plan tier before deletion (for audit trail)
    const { data: plan, error: planError } = await this.supabase
      .from(USER_PLANS_TABLE)
      .select(PLAN_TIER_COLUMN)
      .eq('user_id', userId)
      .single();

    if (planError || !plan) {
      throw new HttpException(
        ACCOUNT_DELETE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    // Write audit record before deleting (GDPR compliance).
    // Not linked via FK — the user row is about to be deleted.
    await this.supabase.from(AUDIT_LOG_TABLE).insert({
      user_id: userId,
      email,
      plan_tier: plan.plan_tier,
    });

    // Cancel active subscription via Grow before deletion
    try {
      await this.billingService.cancelSubscription(userId);
    } catch {
      // Non-blocking — user may not have an active subscription
      this.logger.log(
        `No active subscription to cancel for user ${userId} (or cancel failed)`,
      );
    }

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
