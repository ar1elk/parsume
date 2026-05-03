import { Polar } from '@polar-sh/sdk';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotImplementedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  POLAR_CLIENT_TOKEN,
  POLAR_PRODUCT_IDS_TOKEN,
  SUPABASE_CLIENT_TOKEN,
} from '../consts';
import { errorMessage } from '../helpers';
import { PlanTier } from '../plan/plan.types';
import type { TypedSupabaseClient } from '../types/database.types';
import {
  CHECKOUT_FAILED,
  CHECKOUT_SUCCESS_QUERY,
  METADATA_PLAN_TIER,
  METADATA_USER_ID,
  PORTAL_FAILED,
  TOP_UP_NOT_AVAILABLE,
} from './billing.constants';
import type {
  CheckoutSessionResponse,
  CheckoutablePlanTier,
  PolarProductIds,
  PortalSessionResponse,
} from './billing.types';

const SUBSCRIPTION_TIERS: ReadonlySet<string> = new Set([
  PlanTier.STARTER,
  PlanTier.PRO,
  PlanTier.BUSINESS,
]);

const ACTIVE_SUBSCRIPTION_STATUSES: ReadonlySet<string> = new Set([
  'active',
  'trialing',
]);

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @Inject(POLAR_CLIENT_TOKEN) private readonly polar: Polar,
    @Inject(POLAR_PRODUCT_IDS_TOKEN)
    private readonly productIds: PolarProductIds,
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: TypedSupabaseClient,
    private readonly config: ConfigService,
  ) {}

  async createCheckoutSession(
    userId: string,
    planTier: CheckoutablePlanTier,
  ): Promise<CheckoutSessionResponse> {
    // Polar rejects creating a fresh checkout when an active subscription
    // already exists. For sub-to-sub plan changes we update the existing
    // subscription via Polar's API: the saved payment method is charged
    // for the prorated difference and the plan flips immediately. The
    // customer portal is reserved for "Manage Subscription" (cancel,
    // payment method, invoices) — going there for an upgrade would force
    // the user to find and click the plan change manually, which feels
    // worse than an in-app one-click upgrade.
    if (SUBSCRIPTION_TIERS.has(planTier)) {
      const existing = await this.findActiveSubscription(userId);
      if (existing) {
        return this.changeSubscriptionPlan(userId, existing, planTier);
      }
    }

    return this.createNewCheckout(userId, planTier);
  }

  async createPortalSession(userId: string): Promise<PortalSessionResponse> {
    const webUrl = this.config.get<string>('WEB_URL') as string;
    try {
      const session = await this.polar.customerSessions.create({
        externalCustomerId: userId,
        // Adds a "Back" button in Polar's portal that returns the user
        // to the dashboard after they finish managing their subscription.
        returnUrl: `${webUrl}/dashboard`,
      });
      return { url: session.customerPortalUrl };
    } catch (err) {
      this.logger.error(
        { err: errorMessage(err), userId },
        'Failed to create Polar customer portal session',
      );
      throw new InternalServerErrorException(PORTAL_FAILED);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  createWalletTopUpSession(_requestCount: number): never {
    // Phase 3: one-time checkout that credits user_plans.wallet_balance
    // via order.paid webhook. Disabled until subscription tiers + overage land.
    throw new NotImplementedException(TOP_UP_NOT_AVAILABLE);
  }

  private async createNewCheckout(
    userId: string,
    planTier: CheckoutablePlanTier,
  ): Promise<CheckoutSessionResponse> {
    const productId = this.productIds[planTier];
    const webUrl = this.config.get<string>('WEB_URL') as string;

    try {
      // No customerEmail: Polar validates email domains (DNS MX check) at
      // checkout creation, which rejects seeded test addresses like
      // @example.com. Letting Polar collect the email at checkout also
      // gives users the chance to use a different billing email than
      // their app login. For returning customers, Polar reuses the
      // email tied to externalCustomerId.
      const checkout = await this.polar.checkouts.create({
        products: [productId],
        externalCustomerId: userId,
        successUrl: `${webUrl}/dashboard?${CHECKOUT_SUCCESS_QUERY}&target=${planTier}`,
        metadata: {
          [METADATA_USER_ID]: userId,
          [METADATA_PLAN_TIER]: planTier,
        },
      });
      return { url: checkout.url };
    } catch (err) {
      this.logger.error(
        { err: errorMessage(err), userId, planTier },
        'Failed to create Polar checkout',
      );
      throw new InternalServerErrorException(CHECKOUT_FAILED);
    }
  }

  private async findActiveSubscription(userId: string): Promise<string | null> {
    const { data, error } = await this.supabase
      .from('user_plans')
      .select('polar_subscription_id, plan_tier, subscription_status')
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;
    if (!data.polar_subscription_id) return null;
    if (!SUBSCRIPTION_TIERS.has(data.plan_tier)) return null;
    if (!ACTIVE_SUBSCRIPTION_STATUSES.has(data.subscription_status))
      return null;

    return data.polar_subscription_id;
  }

  private async changeSubscriptionPlan(
    userId: string,
    subscriptionId: string,
    planTier: CheckoutablePlanTier,
  ): Promise<CheckoutSessionResponse> {
    const productId = this.productIds[planTier];
    const webUrl = this.config.get<string>('WEB_URL') as string;

    try {
      await this.polar.subscriptions.update({
        id: subscriptionId,
        subscriptionUpdate: {
          productId,
          // 'prorate' = plan changes immediately, prorated difference rolls
          // into the NEXT renewal invoice. No mid-cycle charge, no credit
          // pool to track or preview. Polar has no API to preview the
          // exact proration before applying it
          // (https://github.com/polarsource/polar/issues/9218), so this
          // sidesteps the "what will be charged today?" question by
          // making the truthful answer always "$0 today, adjusted on
          // your next renewal."
          prorationBehavior: 'prorate',
        },
      });
      // Polar will fire subscription.updated → SubscriptionHandler.upsert
      // updates user_plans. The dashboard's PostCheckoutHandler polls until
      // plan_tier matches the target, then shows the upgrade toast.
      return {
        url: `${webUrl}/dashboard?${CHECKOUT_SUCCESS_QUERY}&target=${planTier}`,
      };
    } catch (err) {
      this.logger.error(
        { err: errorMessage(err), userId, subscriptionId, planTier },
        'Failed to update Polar subscription',
      );
      throw new InternalServerErrorException(CHECKOUT_FAILED);
    }
  }
}
