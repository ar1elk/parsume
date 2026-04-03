import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PlanService } from 'src/plan/plan.service';
import {
  OVERAGE_COST_PER_REQUEST,
  PLAN_LIMITS,
  PlanTier,
  type UserPlanRow,
} from 'src/plan/plan.types';
import type { Database } from 'src/types/database.types';
import {
  ALREADY_ON_PLAN,
  BILLING_PERIOD_DAYS,
  CANNOT_DOWNGRADE_STARTER_PACK,
  CFIELD_PAYMENT_PURPOSE,
  CFIELD_PLAN_TIER,
  CFIELD_REMAINING_DAYS,
  CFIELD_REQUEST_COUNT,
  CFIELD_USER_ID,
  CHECKOUT_DESCRIPTION_PREFIX,
  DEFAULT_FULL_NAME,
  DEFAULT_PHONE,
  DOWNGRADE_MUST_BE_LOWER,
  INVALID_PLAN_FOR_CHECKOUT,
  MS_PER_DAY,
  NO_ACTIVE_SUBSCRIPTION,
  NOT_A_SUBSCRIPTION_TIER,
  PLAN_PRICES,
  PRORATION_DECIMAL_PLACES,
  PURCHASABLE_TIERS,
  SUBSCRIPTION_ACTIVE,
  SUBSCRIPTION_CANCELED,
  SUBSCRIPTION_NONE,
  SUBSCRIPTION_PENDING_DOWNGRADE,
  SUBSCRIPTION_TIERS,
  TIER_ORDER,
  WALLET_TOP_UP_DESCRIPTION,
} from './billing.constants';
import { GrowService } from './grow.service';
import {
  GrowChargeType,
  GrowDirectDebitStatus,
  GrowPaymentType,
  PaymentPurpose,
  type GrowWebhookPayload,
} from './grow.types';

const BILLING_PAGE_PATH = '/dashboard/billing';
const CHECKOUT_SUCCESS_QUERY = '?checkout=success';
const DASHBOARD_PATH = '/dashboard';
const WEBHOOK_PATH = '/billing/webhook/grow';

const SAVE_CARD_TOKEN = 1;
const USER_PLANS_TABLE = 'user_plans';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private readonly webUrl: string;
  private readonly apiUrl: string;

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
    private readonly growService: GrowService,
    private readonly planService: PlanService,
    private readonly config: ConfigService,
  ) {
    this.webUrl = this.config.get<string>('CORS_ORIGINS')?.split(',')[0] ?? '';
    this.apiUrl =
      this.config.get<string>('API_URL') ??
      `http://localhost:${this.config.get<number>('PORT') ?? 3000}`;
  }

  // ── Checkout (purchase or prorated upgrade) ──────────

  async createCheckoutSession(
    userId: string,
    email: string,
    planTier: PlanTier,
  ): Promise<{ url: string }> {
    if (!PURCHASABLE_TIERS.has(planTier)) {
      throw new BadRequestException(INVALID_PLAN_FOR_CHECKOUT);
    }

    const plan = await this.planService.getUserPlan(userId);
    if ((plan.plan_tier as PlanTier) === planTier) {
      throw new BadRequestException(ALREADY_ON_PLAN);
    }

    const isSubscription = SUBSCRIPTION_TIERS.has(planTier);
    const pageCode = isSubscription
      ? this.growService.getPageCodeRecurring()
      : this.growService.getPageCode();

    let sum = PLAN_PRICES[planTier];
    let remainingDays = '';

    // Prorated upgrade: credit unused old plan time, charge net difference
    const isUpgrade = this.isUpgrade(plan.plan_tier, planTier);
    if (isUpgrade && this.hasActiveSubscription(plan)) {
      const prorated = this.calculateProration(plan, planTier);
      sum = prorated.netCharge;
      remainingDays = String(prorated.remainingDays);

      // Cancel old subscription before creating new one
      await this.cancelGrowSubscription(plan);
    }

    const successUrl = `${this.webUrl}${BILLING_PAGE_PATH}${CHECKOUT_SUCCESS_QUERY}`;
    const cancelUrl = `${this.webUrl}${BILLING_PAGE_PATH}`;
    const notifyUrl = `${this.apiUrl}${WEBHOOK_PATH}`;
    const description = `${CHECKOUT_DESCRIPTION_PREFIX} — ${planTier}`;

    const response = await this.growService.createPaymentProcess({
      pageCode,
      userId: this.growService.getGrowUserId(),
      apiKey: this.growService.getApiKey(),
      chargeType: GrowChargeType.REGULAR,
      sum,
      successUrl,
      cancelUrl,
      description,
      notifyUrl,
      saveCardToken: SAVE_CARD_TOKEN,
      'pageField[email]': email,
      'pageField[fullName]': DEFAULT_FULL_NAME,
      'pageField[phone]': DEFAULT_PHONE,
      [CFIELD_USER_ID]: userId,
      [CFIELD_PLAN_TIER]: planTier,
      [CFIELD_PAYMENT_PURPOSE]: PaymentPurpose.CHECKOUT,
      [CFIELD_REMAINING_DAYS]: remainingDays,
    });

    return { url: response.data.url };
  }

  // ── Wallet Top-Up ────────────────────────────────────

  async createWalletTopUpSession(
    userId: string,
    email: string,
    requestCount: number,
  ): Promise<{ url: string }> {
    const plan = await this.planService.getUserPlan(userId);

    if (!SUBSCRIPTION_TIERS.has(plan.plan_tier)) {
      throw new ForbiddenException(NOT_A_SUBSCRIPTION_TIER);
    }

    const overageCost = plan.overage_cost_per_request
      ? Number(plan.overage_cost_per_request)
      : null;

    if (!overageCost) {
      throw new ForbiddenException(NOT_A_SUBSCRIPTION_TIER);
    }

    const sum = Number(
      (requestCount * overageCost).toFixed(PRORATION_DECIMAL_PLACES),
    );

    // One-click charge if user has a saved card token
    if (plan.grow_card_token) {
      await this.chargeTokenAndTopUp(plan, userId, sum, requestCount);
      const successUrl = `${this.webUrl}${DASHBOARD_PATH}`;
      return { url: successUrl };
    }

    // No saved token — redirect to Grow payment page
    const successUrl = `${this.webUrl}${BILLING_PAGE_PATH}${CHECKOUT_SUCCESS_QUERY}`;
    const cancelUrl = `${this.webUrl}${BILLING_PAGE_PATH}`;
    const notifyUrl = `${this.apiUrl}${WEBHOOK_PATH}`;

    const response = await this.growService.createPaymentProcess({
      pageCode: this.growService.getPageCode(),
      userId: this.growService.getGrowUserId(),
      apiKey: this.growService.getApiKey(),
      chargeType: GrowChargeType.REGULAR,
      sum,
      successUrl,
      cancelUrl,
      description: WALLET_TOP_UP_DESCRIPTION,
      notifyUrl,
      saveCardToken: SAVE_CARD_TOKEN,
      'pageField[email]': email,
      'pageField[fullName]': DEFAULT_FULL_NAME,
      'pageField[phone]': DEFAULT_PHONE,
      [CFIELD_USER_ID]: userId,
      [CFIELD_PAYMENT_PURPOSE]: PaymentPurpose.WALLET_TOP_UP,
      [CFIELD_REQUEST_COUNT]: String(requestCount),
    });

    return { url: response.data.url };
  }

  // ── Cancel Subscription ──────────────────────────────

  async cancelSubscription(userId: string): Promise<void> {
    const plan = await this.planService.getUserPlan(userId);

    if (!this.hasActiveSubscription(plan)) {
      throw new BadRequestException(NO_ACTIVE_SUBSCRIPTION);
    }

    await this.cancelGrowSubscription(plan);

    await this.supabase
      .from(USER_PLANS_TABLE)
      .update({ subscription_status: SUBSCRIPTION_CANCELED })
      .eq('user_id', userId);
  }

  // ── Request Downgrade ────────────────────────────────

  async requestDowngrade(userId: string, targetTier: PlanTier): Promise<void> {
    const plan = await this.planService.getUserPlan(userId);

    if (targetTier === PlanTier.STARTER_PACK) {
      throw new BadRequestException(CANNOT_DOWNGRADE_STARTER_PACK);
    }

    const currentIndex = TIER_ORDER.indexOf(plan.plan_tier);
    const targetIndex = TIER_ORDER.indexOf(targetTier);

    if (targetIndex >= currentIndex) {
      throw new BadRequestException(DOWNGRADE_MUST_BE_LOWER);
    }

    if (!this.hasActiveSubscription(plan)) {
      throw new BadRequestException(NO_ACTIVE_SUBSCRIPTION);
    }

    // Cancel the recurring charge so no more billing cycles fire
    await this.cancelGrowSubscription(plan);

    // Set pending downgrade — cron job processes it after period_end
    await this.supabase
      .from(USER_PLANS_TABLE)
      .update({
        subscription_status: SUBSCRIPTION_PENDING_DOWNGRADE,
        pending_plan_tier: targetTier,
      })
      .eq('user_id', userId);
  }

  // ── Webhook Handler ──────────────────────────────────

  async handleWebhook(payload: GrowWebhookPayload): Promise<void> {
    const { data } = payload;
    const userId = data.customFields?.cField1;
    const planTier = data.customFields?.cField2;
    const purpose = data.customFields?.cField3 as PaymentPurpose | undefined;

    if (!userId) {
      this.logger.warn('Webhook missing userId in cField1');
      return;
    }

    // Fire-and-forget approve — transaction processes regardless
    this.approveTransactionSafe(data);

    // Idempotency: skip if this transaction was already processed
    const plan = await this.planService.getUserPlan(userId);
    if (plan.grow_transaction_id === data.transactionId) {
      this.logger.log(
        `Duplicate webhook for transaction ${data.transactionId}, skipping`,
      );
      return;
    }

    if (purpose === PaymentPurpose.CHECKOUT && planTier) {
      await this.handleCheckoutWebhook(userId, planTier as PlanTier, data);
    } else if (purpose === PaymentPurpose.WALLET_TOP_UP) {
      await this.handleWalletTopUpWebhook(userId, data);
    } else {
      // Possibly a recurring subscription renewal (no cFields in renewal webhooks)
      await this.handleRenewalWebhook(userId, data);
    }
  }

  // ── Process Pending Downgrades (called by cron) ──────

  async processPendingDowngrades(): Promise<number> {
    const now = new Date().toISOString();

    const { data: pending, error } = await this.supabase
      .from(USER_PLANS_TABLE)
      .select('user_id, pending_plan_tier')
      .eq('subscription_status', SUBSCRIPTION_PENDING_DOWNGRADE)
      .lt('current_period_end', now);

    if (error) {
      this.logger.error(`Failed to query pending downgrades: ${error.message}`);
      return 0;
    }

    if (!pending || pending.length === 0) {
      return 0;
    }

    let processed = 0;

    for (const row of pending) {
      const targetTier = row.pending_plan_tier as PlanTier | null;
      if (!targetTier) continue;

      const limits = PLAN_LIMITS[targetTier];
      const overageCost = OVERAGE_COST_PER_REQUEST[targetTier];

      const { error: updateError } = await this.supabase
        .from(USER_PLANS_TABLE)
        .update({
          plan_tier: targetTier,
          requests_per_month: limits.requestsPerMonth,
          total_requests: limits.totalRequests,
          overage_cost_per_request: overageCost,
          pending_plan_tier: null,
          subscription_status: SUBSCRIPTION_NONE,
          grow_transaction_id: null,
          grow_transaction_token: null,
          grow_process_id: null,
          grow_asmachta: null,
          current_period_start: null,
          current_period_end: null,
        })
        .eq('user_id', row.user_id);

      if (updateError) {
        this.logger.error(
          `Failed to process downgrade for ${row.user_id}: ${updateError.message}`,
        );
        continue;
      }

      this.logger.log(`Downgraded user ${row.user_id} to ${targetTier}`);
      processed++;
    }

    return processed;
  }

  // ── Private Helpers ──────────────────────────────────

  private async handleCheckoutWebhook(
    userId: string,
    planTier: PlanTier,
    data: GrowWebhookPayload['data'],
  ): Promise<void> {
    const limits = PLAN_LIMITS[planTier];
    const overageCost = OVERAGE_COST_PER_REQUEST[planTier];
    const isSubscription = SUBSCRIPTION_TIERS.has(planTier);

    const now = new Date();
    const remainingDaysStr = data.customFields?.cField5;
    const remainingDays = remainingDaysStr
      ? Number(remainingDaysStr)
      : BILLING_PERIOD_DAYS;

    const periodEnd = isSubscription
      ? new Date(now.getTime() + remainingDays * MS_PER_DAY).toISOString()
      : null;

    const { error } = await this.supabase
      .from(USER_PLANS_TABLE)
      .update({
        plan_tier: planTier,
        requests_per_month: limits.requestsPerMonth,
        total_requests: limits.totalRequests,
        overage_cost_per_request: overageCost,
        subscription_status: isSubscription
          ? SUBSCRIPTION_ACTIVE
          : SUBSCRIPTION_NONE,
        current_period_start: isSubscription ? now.toISOString() : null,
        current_period_end: periodEnd,
        grow_transaction_id: data.transactionId,
        grow_transaction_token: data.transactionToken,
        grow_process_id: data.processId,
        grow_asmachta: data.asmachta,
        grow_card_token: data.cardToken ?? null,
        pending_plan_tier: null,
      })
      .eq('user_id', userId);

    if (error) {
      this.logger.error(
        `Failed to update plan for ${userId}: ${error.message}`,
      );
      throw new InternalServerErrorException(
        'Failed to process checkout webhook',
      );
    }

    this.logger.log(
      `User ${userId} upgraded to ${planTier} (transaction ${data.transactionId})`,
    );
  }

  private async handleWalletTopUpWebhook(
    userId: string,
    data: GrowWebhookPayload['data'],
  ): Promise<void> {
    const requestCountStr = data.customFields?.cField4;
    if (!requestCountStr) {
      this.logger.warn(
        'Wallet top-up webhook missing request count in cField4',
      );
      return;
    }

    const requestCount = Number(requestCountStr);
    const plan = await this.planService.getUserPlan(userId);
    const overageCost = plan.overage_cost_per_request
      ? Number(plan.overage_cost_per_request)
      : 0;
    const creditAmount = Number(
      (requestCount * overageCost).toFixed(PRORATION_DECIMAL_PLACES),
    );

    const currentBalance = Number(plan.wallet_balance);
    const newBalance = Number(
      (currentBalance + creditAmount).toFixed(PRORATION_DECIMAL_PLACES),
    );

    await this.supabase
      .from(USER_PLANS_TABLE)
      .update({
        wallet_balance: newBalance,
        grow_card_token: data.cardToken ?? plan.grow_card_token,
      })
      .eq('user_id', userId);

    this.logger.log(
      `Wallet top-up for ${userId}: +$${creditAmount} (${requestCount} requests)`,
    );
  }

  private async handleRenewalWebhook(
    userId: string,
    data: GrowWebhookPayload['data'],
  ): Promise<void> {
    const plan = await this.planService.getUserPlan(userId);

    if (plan.subscription_status !== SUBSCRIPTION_ACTIVE) {
      this.logger.warn(
        `Renewal webhook for user ${userId} but no active subscription`,
      );
      return;
    }

    const now = new Date();
    const periodEnd = new Date(
      now.getTime() + BILLING_PERIOD_DAYS * MS_PER_DAY,
    ).toISOString();

    await this.supabase
      .from(USER_PLANS_TABLE)
      .update({
        current_period_start: now.toISOString(),
        current_period_end: periodEnd,
        grow_transaction_id: data.transactionId,
        grow_transaction_token: data.transactionToken,
        grow_asmachta: data.asmachta,
      })
      .eq('user_id', userId);

    this.logger.log(
      `Subscription renewal for ${userId} (transaction ${data.transactionId})`,
    );
  }

  private async chargeTokenAndTopUp(
    plan: UserPlanRow,
    userId: string,
    sum: number,
    requestCount: number,
  ): Promise<void> {
    await this.growService.createTransactionWithToken({
      cardToken: plan.grow_card_token as string,
      userId: this.growService.getGrowUserId(),
      sum,
      description: WALLET_TOP_UP_DESCRIPTION,
      paymentType: GrowPaymentType.REGULAR,
      transactionUniqueIdentifier: `wallet_${userId}_${Date.now()}`,
    });

    const overageCost = plan.overage_cost_per_request
      ? Number(plan.overage_cost_per_request)
      : 0;
    const creditAmount = Number(
      (requestCount * overageCost).toFixed(PRORATION_DECIMAL_PLACES),
    );
    const currentBalance = Number(plan.wallet_balance);
    const newBalance = Number(
      (currentBalance + creditAmount).toFixed(PRORATION_DECIMAL_PLACES),
    );

    await this.supabase
      .from(USER_PLANS_TABLE)
      .update({ wallet_balance: newBalance })
      .eq('user_id', userId);
  }

  private calculateProration(
    currentPlan: UserPlanRow,
    newTier: PlanTier,
  ): { netCharge: number; remainingDays: number } {
    const periodEnd = currentPlan.current_period_end
      ? new Date(currentPlan.current_period_end).getTime()
      : 0;
    const now = Date.now();
    const remainingDays = Math.max(
      0,
      Math.ceil((periodEnd - now) / MS_PER_DAY),
    );

    const oldPrice = PLAN_PRICES[currentPlan.plan_tier] ?? 0;
    const newPrice = PLAN_PRICES[newTier] ?? 0;

    const oldCredit = (oldPrice / BILLING_PERIOD_DAYS) * remainingDays;
    const newCharge = (newPrice / BILLING_PERIOD_DAYS) * remainingDays;
    const netCharge = Math.max(
      0,
      Number((newCharge - oldCredit).toFixed(PRORATION_DECIMAL_PLACES)),
    );

    return { netCharge, remainingDays };
  }

  private isUpgrade(currentTier: string, newTier: string): boolean {
    return TIER_ORDER.indexOf(newTier) > TIER_ORDER.indexOf(currentTier);
  }

  private hasActiveSubscription(plan: UserPlanRow): boolean {
    return (
      plan.subscription_status === SUBSCRIPTION_ACTIVE ||
      plan.subscription_status === SUBSCRIPTION_PENDING_DOWNGRADE
    );
  }

  private async cancelGrowSubscription(plan: UserPlanRow): Promise<void> {
    if (
      !plan.grow_transaction_token ||
      !plan.grow_transaction_id ||
      !plan.grow_asmachta
    ) {
      return;
    }

    await this.growService.updateDirectDebit({
      userId: this.growService.getGrowUserId(),
      transactionToken: plan.grow_transaction_token,
      transactionId: plan.grow_transaction_id,
      asmachta: plan.grow_asmachta,
      changeStatus: GrowDirectDebitStatus.CANCELED,
    });
  }

  private approveTransactionSafe(data: GrowWebhookPayload['data']): void {
    this.growService
      .approveTransaction({
        pageCode: this.growService.getPageCode(),
        apiKey: this.growService.getApiKey(),
        transactionId: data.transactionId,
        transactionToken: data.transactionToken,
        transactionTypeId: Number(data.transactionTypeId),
        paymentType: Number(data.paymentType),
        sum: Number(data.sum),
        firstPaymentSum: Number(data.firstPaymentSum),
        periodicalPaymentSum: Number(data.periodicalPaymentSum),
        paymentsNum: Number(data.paymentsNum),
        allPaymentsNum: Number(data.allPaymentsNum),
        paymentDate: data.paymentDate,
        asmachta: data.asmachta,
        description: data.description,
        fullName: data.fullName,
        payerPhone: data.payerPhone,
        payerEmail: data.payerEmail,
        cardSuffix: data.cardSuffix,
        cardType: data.cardType,
        cardTypeCode: Number(data.cardTypeCode),
        cardBrand: data.cardBrand,
        cardBrandCode: Number(data.cardBrandCode),
        cardExp: data.cardExp,
        processId: data.processId,
        processToken: data.processToken,
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.warn(
          `approveTransaction failed for ${data.transactionId}: ${message}`,
        );
      });
  }
}
