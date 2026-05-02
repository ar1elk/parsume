import { InternalServerErrorException } from '@nestjs/common';
import { OrderPaidHandler } from './order-paid.handler';
import {
  METADATA_PLAN_TIER,
  WEBHOOK_HANDLER_FAILED,
  WEBHOOK_MISSING_EXTERNAL_ID,
} from '../billing.constants';
import { PlanTier } from '../../plan/plan.types';
import type { PolarOrder } from '../webhook.types';
import type { PolarProductIds } from '../billing.types';

const productIds: PolarProductIds = {
  [PlanTier.STARTER_PACK]: 'prod_starter_pack',
  [PlanTier.STARTER]: 'prod_starter',
  [PlanTier.PRO]: 'prod_pro',
  [PlanTier.BUSINESS]: 'prod_business',
};

function order(overrides: Partial<PolarOrder> = {}): PolarOrder {
  return {
    id: 'order_1',
    status: 'paid',
    netAmount: 500,
    billingReason: 'purchase',
    productId: 'prod_starter_pack',
    customer: { externalId: 'user-abc' },
    metadata: { [METADATA_PLAN_TIER]: PlanTier.STARTER_PACK },
    ...overrides,
  };
}

function buildSupabaseMock(updateError: { message: string } | null = null) {
  const eq = jest.fn().mockResolvedValue({ error: updateError });
  const update = jest.fn().mockReturnValue({ eq });
  const from = jest.fn().mockReturnValue({ update });
  return { from, _update: update, _eq: eq };
}

function buildHandler(supabase: ReturnType<typeof buildSupabaseMock>) {
  return new OrderPaidHandler(supabase as never, productIds);
}

describe('OrderPaidHandler', () => {
  it('upgrades user to starter pack on a valid purchase', async () => {
    const supabase = buildSupabaseMock();
    const handler = buildHandler(supabase);

    await handler.handle(order());

    expect(supabase.from).toHaveBeenCalledWith('user_plans');
    expect(supabase._update).toHaveBeenCalledWith({
      plan_tier: PlanTier.STARTER_PACK,
      requests_per_month: 0,
      total_requests: 50,
      subscription_status: 'active',
    });
    expect(supabase._eq).toHaveBeenCalledWith('user_id', 'user-abc');
  });

  it('throws when external_id is missing — Polar will retry', async () => {
    const supabase = buildSupabaseMock();
    const handler = buildHandler(supabase);

    await expect(
      handler.handle(order({ customer: { externalId: null } })),
    ).rejects.toThrow(WEBHOOK_MISSING_EXTERNAL_ID);
    expect(supabase._update).not.toHaveBeenCalled();
  });

  it('skips renewal orders (billing_reason !== purchase) — handled by subscription events', async () => {
    const supabase = buildSupabaseMock();
    const handler = buildHandler(supabase);

    await handler.handle(order({ billingReason: 'subscription_cycle' }));

    expect(supabase._update).not.toHaveBeenCalled();
  });

  it('refuses to grant when productId does NOT match starter pack (defense in depth)', async () => {
    const supabase = buildSupabaseMock();
    const handler = buildHandler(supabase);

    // Metadata claims starter pack but product_id is a Pro subscription.
    await handler.handle(
      order({
        productId: productIds[PlanTier.PRO],
        metadata: { [METADATA_PLAN_TIER]: PlanTier.STARTER_PACK },
      }),
    );

    expect(supabase._update).not.toHaveBeenCalled();
  });

  it('skips when metadata.plan_tier is not STARTER_PACK (e.g. unknown one-time product)', async () => {
    const supabase = buildSupabaseMock();
    const handler = buildHandler(supabase);

    await handler.handle(
      order({ metadata: { [METADATA_PLAN_TIER]: 'something_else' } }),
    );

    expect(supabase._update).not.toHaveBeenCalled();
  });

  it('throws on DB failure so Polar retries the delivery', async () => {
    const supabase = buildSupabaseMock({ message: 'connection lost' });
    const handler = buildHandler(supabase);

    await expect(handler.handle(order())).rejects.toEqual(
      new InternalServerErrorException(WEBHOOK_HANDLER_FAILED),
    );
  });

  it('does not auto-generate an API key (raw key would be unrecoverable)', async () => {
    // The handler should NOT call any apiKeysService method. We don't inject
    // one — if the handler tries, this test will fail with a TypeError on
    // construction. Re-asserting the intent here.
    const supabase = buildSupabaseMock();
    const handler = buildHandler(supabase);

    await handler.handle(order());

    // Only one DB write: the user_plans upgrade. No api_keys table access.
    expect(supabase.from).toHaveBeenCalledTimes(1);
    expect(supabase.from).toHaveBeenCalledWith('user_plans');
  });
});
