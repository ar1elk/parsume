import { ConfigService } from '@nestjs/config';
import {
  InternalServerErrorException,
  NotImplementedException,
} from '@nestjs/common';
import { BillingService } from './billing.service';
import { PlanTier } from '../plan/plan.types';
import type { CheckoutablePlanTier } from './billing.types';
import {
  CHECKOUT_FAILED,
  CHECKOUT_SUCCESS_QUERY,
  METADATA_PLAN_TIER,
  METADATA_USER_ID,
  PORTAL_FAILED,
  TOP_UP_NOT_AVAILABLE,
} from './billing.constants';
import type { PolarProductIds } from './billing.types';

describe('BillingService', () => {
  const productIds: PolarProductIds = {
    [PlanTier.STARTER_PACK]: 'prod_starter_pack',
    [PlanTier.STARTER]: 'prod_starter',
    [PlanTier.PRO]: 'prod_pro',
    [PlanTier.BUSINESS]: 'prod_business',
  };

  const userId = 'user-123';
  const webUrl = 'http://localhost:3001';

  let polar: {
    checkouts: { create: jest.Mock };
    customerSessions: { create: jest.Mock };
    subscriptions: { update: jest.Mock };
  };
  let config: ConfigService;
  let supabase: {
    from: jest.Mock;
    _single: jest.Mock;
  };
  let service: BillingService;

  function mockUserPlan(
    plan: {
      polar_subscription_id?: string | null;
      plan_tier?: string;
      subscription_status?: string;
    } | null,
  ) {
    supabase._single.mockResolvedValue({
      data: plan,
      error: plan ? null : { code: 'PGRST116' },
    });
  }

  beforeEach(() => {
    polar = {
      checkouts: { create: jest.fn() },
      customerSessions: { create: jest.fn() },
      subscriptions: { update: jest.fn() },
    };
    const single = jest
      .fn()
      .mockResolvedValue({ data: null, error: { code: 'PGRST116' } });
    const eq = jest.fn().mockReturnValue({ single });
    const select = jest.fn().mockReturnValue({ eq });
    supabase = {
      from: jest.fn().mockReturnValue({ select }),
      _single: single,
    };
    config = {
      get: jest.fn().mockReturnValue(webUrl),
    } as unknown as ConfigService;
    service = new BillingService(
      polar as never,
      productIds,
      supabase as never,
      config,
    );
  });

  describe('createCheckoutSession', () => {
    it('builds a checkout for the requested plan tier with metadata', async () => {
      polar.checkouts.create.mockResolvedValue({
        url: 'https://polar.example/checkout/abc',
      });

      const result = await service.createCheckoutSession(
        userId,
        PlanTier.STARTER_PACK,
      );

      expect(polar.checkouts.create).toHaveBeenCalledWith({
        products: [productIds[PlanTier.STARTER_PACK]],
        externalCustomerId: userId,
        successUrl: `${webUrl}/dashboard?${CHECKOUT_SUCCESS_QUERY}&target=${PlanTier.STARTER_PACK}`,
        metadata: {
          [METADATA_USER_ID]: userId,
          [METADATA_PLAN_TIER]: PlanTier.STARTER_PACK,
        },
      });
      expect(result).toEqual({ url: 'https://polar.example/checkout/abc' });
    });

    it.each<CheckoutablePlanTier>([
      PlanTier.STARTER,
      PlanTier.PRO,
      PlanTier.BUSINESS,
    ])('maps %s to its product id', async (tier) => {
      polar.checkouts.create.mockResolvedValue({
        url: 'https://polar.example/x',
      });

      await service.createCheckoutSession(userId, tier);

      expect(polar.checkouts.create).toHaveBeenCalledWith(
        expect.objectContaining({ products: [productIds[tier]] }),
      );
    });

    it('throws InternalServerErrorException with safe message on Polar failure', async () => {
      polar.checkouts.create.mockRejectedValue(new Error('upstream 503'));

      await expect(
        service.createCheckoutSession(userId, PlanTier.PRO),
      ).rejects.toEqual(new InternalServerErrorException(CHECKOUT_FAILED));
    });

    describe('with an active subscription', () => {
      const subscriptionId = 'sub_existing';

      beforeEach(() => {
        mockUserPlan({
          polar_subscription_id: subscriptionId,
          plan_tier: PlanTier.STARTER,
          subscription_status: 'active',
        });
      });

      it('updates the existing subscription instead of creating a new checkout', async () => {
        polar.subscriptions.update.mockResolvedValue({});

        const result = await service.createCheckoutSession(
          userId,
          PlanTier.PRO,
        );

        // No new checkout AND no portal redirect — the user has an active sub
        // and the new tier is also a sub, so we update in place. The saved
        // card is charged for the prorated difference (prorationBehavior:
        // 'invoice') and the plan flips immediately.
        expect(polar.subscriptions.update).toHaveBeenCalledWith({
          id: subscriptionId,
          subscriptionUpdate: {
            productId: productIds[PlanTier.PRO],
            prorationBehavior: 'prorate',
          },
        });
        expect(polar.checkouts.create).not.toHaveBeenCalled();
        expect(polar.customerSessions.create).not.toHaveBeenCalled();
        expect(result.url).toContain(`?${CHECKOUT_SUCCESS_QUERY}`);
        expect(result.url).toContain(`target=${PlanTier.PRO}`);
      });

      it('falls back to checkout for STARTER_PACK (one-time product, not a sub)', async () => {
        polar.checkouts.create.mockResolvedValue({
          url: 'https://polar.example/checkout/x',
        });

        await service.createCheckoutSession(userId, PlanTier.STARTER_PACK);

        expect(polar.subscriptions.update).not.toHaveBeenCalled();
        expect(polar.checkouts.create).toHaveBeenCalled();
      });

      it('throws when Polar rejects the subscription update', async () => {
        polar.subscriptions.update.mockRejectedValue(new Error('upstream'));

        await expect(
          service.createCheckoutSession(userId, PlanTier.PRO),
        ).rejects.toEqual(new InternalServerErrorException(CHECKOUT_FAILED));
      });
    });

    describe('without an active subscription', () => {
      it('treats inactive subscription as no subscription (creates new checkout)', async () => {
        mockUserPlan({
          polar_subscription_id: 'sub_old',
          plan_tier: PlanTier.STARTER,
          subscription_status: 'canceled',
        });
        polar.checkouts.create.mockResolvedValue({
          url: 'https://polar.example/checkout/y',
        });

        await service.createCheckoutSession(userId, PlanTier.PRO);

        expect(polar.subscriptions.update).not.toHaveBeenCalled();
        expect(polar.checkouts.create).toHaveBeenCalled();
      });
    });
  });

  describe('createPortalSession', () => {
    it('returns the Polar customer portal URL', async () => {
      polar.customerSessions.create.mockResolvedValue({
        customerPortalUrl: 'https://polar.example/portal/xyz',
        token: 'tok',
      });

      const result = await service.createPortalSession(userId);

      expect(polar.customerSessions.create).toHaveBeenCalledWith({
        externalCustomerId: userId,
        returnUrl: `${webUrl}/dashboard`,
      });
      expect(result).toEqual({ url: 'https://polar.example/portal/xyz' });
    });

    it('throws on Polar failure', async () => {
      polar.customerSessions.create.mockRejectedValue(new Error('boom'));

      await expect(service.createPortalSession(userId)).rejects.toEqual(
        new InternalServerErrorException(PORTAL_FAILED),
      );
    });
  });

  describe('createWalletTopUpSession', () => {
    it('throws NotImplemented (Phase 3)', () => {
      expect(() => service.createWalletTopUpSession(100)).toThrow(
        new NotImplementedException(TOP_UP_NOT_AVAILABLE),
      );
    });
  });
});
