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
  const email = 'user@example.com';
  const webUrl = 'http://localhost:3001';

  let polar: {
    checkouts: { create: jest.Mock };
    customerSessions: { create: jest.Mock };
  };
  let config: ConfigService;
  let service: BillingService;

  beforeEach(() => {
    polar = {
      checkouts: { create: jest.fn() },
      customerSessions: { create: jest.fn() },
    };
    config = {
      get: jest.fn().mockReturnValue(webUrl),
    } as unknown as ConfigService;
    service = new BillingService(polar as never, productIds, config);
  });

  describe('createCheckoutSession', () => {
    it('builds a checkout for the requested plan tier with metadata', async () => {
      polar.checkouts.create.mockResolvedValue({
        url: 'https://polar.example/checkout/abc',
      });

      const result = await service.createCheckoutSession(
        userId,
        email,
        PlanTier.STARTER_PACK,
      );

      expect(polar.checkouts.create).toHaveBeenCalledWith({
        products: [productIds[PlanTier.STARTER_PACK]],
        externalCustomerId: userId,
        customerEmail: email,
        successUrl: `${webUrl}/dashboard?${CHECKOUT_SUCCESS_QUERY}`,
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

      await service.createCheckoutSession(userId, email, tier);

      expect(polar.checkouts.create).toHaveBeenCalledWith(
        expect.objectContaining({ products: [productIds[tier]] }),
      );
    });

    it('throws InternalServerErrorException with safe message on Polar failure', async () => {
      polar.checkouts.create.mockRejectedValue(new Error('upstream 503'));

      await expect(
        service.createCheckoutSession(userId, email, PlanTier.PRO),
      ).rejects.toEqual(new InternalServerErrorException(CHECKOUT_FAILED));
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
