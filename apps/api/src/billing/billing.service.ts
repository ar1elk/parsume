import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import type { Database } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PLAN_LIMITS, PlanTier } from 'src/plan/plan.types';
import {
  STRIPE_CLIENT_TOKEN,
  STRIPE_PRICE_IDS,
  SUBSCRIPTION_MODE,
  PAYMENT_MODE,
  STRIPE_WEBHOOK_EVENTS,
  SUBSCRIPTION_STATUS,
  CHECKOUT_SESSION_FAILED,
  PORTAL_SESSION_FAILED,
  STRIPE_CUSTOMER_LOOKUP_FAILED,
  INVALID_PLAN_TIER,
} from './billing.constants';
import type {
  CheckoutSessionResponse,
  PortalSessionResponse,
} from './billing.types';

const STRIPE_NOT_CONFIGURED =
  'Stripe is not configured. Set STRIPE_SECRET_KEY in .env to enable billing.';

@Injectable()
export class BillingService {
  constructor(
    @Inject(STRIPE_CLIENT_TOKEN)
    private readonly stripe: Stripe | null,
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
  ) {}

  private requireStripe(): Stripe {
    if (!this.stripe) {
      throw new InternalServerErrorException(STRIPE_NOT_CONFIGURED);
    }
    return this.stripe;
  }

  async createCheckoutSession(
    userId: string,
    email: string | undefined,
    planTier: string,
  ): Promise<CheckoutSessionResponse> {
    const priceId = STRIPE_PRICE_IDS[planTier as PlanTier];
    if (!priceId) {
      throw new BadRequestException(INVALID_PLAN_TIER);
    }

    const customerId = await this.getOrCreateStripeCustomer(userId, email);
    const webUrl = process.env.WEB_URL ?? 'http://localhost:3001';
    const isOneTime = planTier === (PlanTier.STARTER_PACK as string);

    try {
      const session = await this.requireStripe().checkout.sessions.create({
        customer: customerId,
        mode: isOneTime ? PAYMENT_MODE : SUBSCRIPTION_MODE,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${webUrl}/dashboard/billing?checkout=success`,
        cancel_url: `${webUrl}/dashboard/billing?checkout=cancelled`,
        client_reference_id: userId,
        metadata: { plan_tier: planTier },
      });

      return { url: session.url as string };
    } catch {
      throw new InternalServerErrorException(CHECKOUT_SESSION_FAILED);
    }
  }

  async createPortalSession(userId: string): Promise<PortalSessionResponse> {
    const { data } = await this.supabase
      .from('user_plans')
      .select('stripe_customer_id')
      .eq('user_id', userId)
      .single();

    if (!data?.stripe_customer_id) {
      throw new BadRequestException(
        'No billing account found. Subscribe to a plan first.',
      );
    }

    const webUrl = process.env.WEB_URL ?? 'http://localhost:3001';

    try {
      const session = await this.requireStripe().billingPortal.sessions.create({
        customer: data.stripe_customer_id,
        return_url: `${webUrl}/dashboard/billing`,
      });

      return { url: session.url };
    } catch {
      throw new InternalServerErrorException(PORTAL_SESSION_FAILED);
    }
  }

  async handleWebhookEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case STRIPE_WEBHOOK_EVENTS.CHECKOUT_COMPLETED:
        await this.handleCheckoutCompleted(event.data.object);
        break;
      case STRIPE_WEBHOOK_EVENTS.SUBSCRIPTION_UPDATED:
        await this.handleSubscriptionUpdated(event.data.object);
        break;
      case STRIPE_WEBHOOK_EVENTS.SUBSCRIPTION_DELETED:
        await this.handleSubscriptionDeleted(event.data.object);
        break;
      case STRIPE_WEBHOOK_EVENTS.INVOICE_PAYMENT_FAILED:
        await this.handleInvoicePaymentFailed(event.data.object);
        break;
    }
  }

  private async getOrCreateStripeCustomer(
    userId: string,
    email: string | undefined,
  ): Promise<string> {
    const { data } = await this.supabase
      .from('user_plans')
      .select('stripe_customer_id')
      .eq('user_id', userId)
      .single();

    if (data?.stripe_customer_id) {
      return data.stripe_customer_id;
    }

    try {
      const customer = await this.requireStripe().customers.create({
        email,
        metadata: { user_id: userId },
      });

      await this.supabase
        .from('user_plans')
        .update({ stripe_customer_id: customer.id })
        .eq('user_id', userId);

      return customer.id;
    } catch {
      throw new InternalServerErrorException(STRIPE_CUSTOMER_LOOKUP_FAILED);
    }
  }

  private async handleCheckoutCompleted(
    session: Stripe.Checkout.Session,
  ): Promise<void> {
    const userId = session.client_reference_id;
    const planTier = session.metadata?.plan_tier as PlanTier;
    if (!userId || !planTier) return;

    const limits = PLAN_LIMITS[planTier];
    if (!limits) return;

    // One-time purchase (starter pack): no subscription to retrieve
    if (planTier === PlanTier.STARTER_PACK) {
      await this.supabase
        .from('user_plans')
        .update({
          plan_tier: planTier,
          requests_per_month: limits.requestsPerMonth,
          total_requests: limits.totalRequests,
          stripe_customer_id: session.customer as string,
          subscription_status: SUBSCRIPTION_STATUS.NONE,
        })
        .eq('user_id', userId);
      return;
    }

    // Subscription purchase
    const subscription = await this.requireStripe().subscriptions.retrieve(
      session.subscription as string,
    );

    const firstItem = subscription.items.data[0];
    const periodStart = firstItem
      ? new Date(firstItem.current_period_start * 1000).toISOString()
      : null;
    const periodEnd = firstItem
      ? new Date(firstItem.current_period_end * 1000).toISOString()
      : null;

    await this.supabase
      .from('user_plans')
      .update({
        plan_tier: planTier,
        requests_per_month: limits.requestsPerMonth,
        total_requests: limits.totalRequests,
        stripe_customer_id: session.customer as string,
        stripe_subscription_id: session.subscription as string,
        subscription_status: SUBSCRIPTION_STATUS.ACTIVE,
        current_period_start: periodStart,
        current_period_end: periodEnd,
      })
      .eq('user_id', userId);
  }

  private async handleSubscriptionUpdated(
    subscription: Stripe.Subscription,
  ): Promise<void> {
    const customerId =
      typeof subscription.customer === 'string'
        ? subscription.customer
        : subscription.customer.id;

    const priceId = subscription.items.data[0]?.price?.id;
    const planTier = this.getPlanTierFromPriceId(priceId);
    if (!planTier) return;

    const limits = PLAN_LIMITS[planTier];
    const firstItem = subscription.items.data[0];
    const periodStart = firstItem
      ? new Date(firstItem.current_period_start * 1000).toISOString()
      : null;
    const periodEnd = firstItem
      ? new Date(firstItem.current_period_end * 1000).toISOString()
      : null;

    await this.supabase
      .from('user_plans')
      .update({
        plan_tier: planTier,
        requests_per_month: limits.requestsPerMonth,
        total_requests: limits.totalRequests,
        subscription_status: subscription.status,
        current_period_start: periodStart,
        current_period_end: periodEnd,
      })
      .eq('stripe_customer_id', customerId);
  }

  private async handleSubscriptionDeleted(
    subscription: Stripe.Subscription,
  ): Promise<void> {
    const customerId =
      typeof subscription.customer === 'string'
        ? subscription.customer
        : subscription.customer.id;

    const unpaidDefaults = PLAN_LIMITS[PlanTier.UNPAID];

    await this.supabase
      .from('user_plans')
      .update({
        plan_tier: PlanTier.UNPAID,
        requests_per_month: unpaidDefaults.requestsPerMonth,
        total_requests: unpaidDefaults.totalRequests,
        stripe_subscription_id: null,
        subscription_status: SUBSCRIPTION_STATUS.CANCELLED,
        current_period_start: null,
        current_period_end: null,
      })
      .eq('stripe_customer_id', customerId);
  }

  private async handleInvoicePaymentFailed(
    invoice: Stripe.Invoice,
  ): Promise<void> {
    const customerId =
      typeof invoice.customer === 'string'
        ? invoice.customer
        : invoice.customer?.id;

    if (!customerId) return;

    await this.supabase
      .from('user_plans')
      .update({
        subscription_status: SUBSCRIPTION_STATUS.PAST_DUE,
      })
      .eq('stripe_customer_id', customerId);
  }

  private getPlanTierFromPriceId(priceId: string | undefined): PlanTier | null {
    if (!priceId) return null;

    for (const [tier, id] of Object.entries(STRIPE_PRICE_IDS)) {
      if (id === priceId) return tier as PlanTier;
    }
    return null;
  }
}
