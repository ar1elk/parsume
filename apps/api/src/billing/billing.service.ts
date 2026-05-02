import { Polar } from '@polar-sh/sdk';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotImplementedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { POLAR_CLIENT_TOKEN, POLAR_PRODUCT_IDS_TOKEN } from '../consts';
import { errorMessage } from '../helpers';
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

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @Inject(POLAR_CLIENT_TOKEN) private readonly polar: Polar,
    @Inject(POLAR_PRODUCT_IDS_TOKEN)
    private readonly productIds: PolarProductIds,
    private readonly config: ConfigService,
  ) {}

  async createCheckoutSession(
    userId: string,
    email: string,
    planTier: CheckoutablePlanTier,
  ): Promise<CheckoutSessionResponse> {
    const productId = this.productIds[planTier];
    const webUrl = this.config.get<string>('WEB_URL') as string;

    try {
      const checkout = await this.polar.checkouts.create({
        products: [productId],
        externalCustomerId: userId,
        customerEmail: email,
        successUrl: `${webUrl}/dashboard?${CHECKOUT_SUCCESS_QUERY}`,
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

  async createPortalSession(userId: string): Promise<PortalSessionResponse> {
    try {
      const session = await this.polar.customerSessions.create({
        externalCustomerId: userId,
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
}
