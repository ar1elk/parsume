import { InternalServerErrorException } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import {
  POLAR_EVENT_ORDER_PAID,
  POLAR_EVENT_ORDER_REFUNDED,
  POLAR_EVENT_SUBSCRIPTION_ACTIVE,
  POLAR_EVENT_SUBSCRIPTION_CANCELED,
  POLAR_EVENT_SUBSCRIPTION_CREATED,
  POLAR_EVENT_SUBSCRIPTION_REVOKED,
  POLAR_EVENT_SUBSCRIPTION_UPDATED,
  WEBHOOK_HANDLER_FAILED,
} from './billing.constants';
import type { PolarWebhookEvent } from './webhook.types';

const POSTGRES_UNIQUE_VIOLATION = '23505';

interface MockSupabaseQuery {
  select: jest.Mock;
  insert: jest.Mock;
  eq: jest.Mock;
}

function buildSupabaseMock(
  opts: {
    alreadyProcessed?: boolean;
    insertError?: { code: string } | null;
    selectError?: object | null;
  } = {},
) {
  const selectChain = {
    eq: jest.fn().mockResolvedValue({
      count: opts.alreadyProcessed ? 1 : 0,
      error: opts.selectError ?? null,
    }),
  };
  const fromObj: MockSupabaseQuery = {
    select: jest.fn().mockReturnValue(selectChain),
    insert: jest.fn().mockResolvedValue({ error: opts.insertError ?? null }),
    eq: jest.fn(),
  };
  return {
    from: jest.fn().mockReturnValue(fromObj),
    _selectChain: selectChain,
    _fromObj: fromObj,
  };
}

function buildHandlers() {
  return {
    orderPaidHandler: { handle: jest.fn() },
    orderRefundedHandler: { handle: jest.fn() },
    subscriptionHandler: { upsert: jest.fn(), revoke: jest.fn() },
  };
}

function event(type: string): PolarWebhookEvent {
  return { type, data: { foo: 'bar' } } as unknown as PolarWebhookEvent;
}

describe('WebhookService', () => {
  describe('dispatch', () => {
    it.each([
      [POLAR_EVENT_ORDER_PAID, 'orderPaidHandler', 'handle'] as const,
      [POLAR_EVENT_ORDER_REFUNDED, 'orderRefundedHandler', 'handle'] as const,
      [
        POLAR_EVENT_SUBSCRIPTION_CREATED,
        'subscriptionHandler',
        'upsert',
      ] as const,
      [
        POLAR_EVENT_SUBSCRIPTION_ACTIVE,
        'subscriptionHandler',
        'upsert',
      ] as const,
      [
        POLAR_EVENT_SUBSCRIPTION_UPDATED,
        'subscriptionHandler',
        'upsert',
      ] as const,
      [
        POLAR_EVENT_SUBSCRIPTION_CANCELED,
        'subscriptionHandler',
        'upsert',
      ] as const,
      [
        POLAR_EVENT_SUBSCRIPTION_REVOKED,
        'subscriptionHandler',
        'revoke',
      ] as const,
    ])('routes %s to %s.%s', async (type, handlerName, methodName) => {
      const supabase = buildSupabaseMock();
      const handlers = buildHandlers();
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await service.handle(event(type), 'wh-1');

      const handler = handlers[handlerName];
      const fn = (handler as Record<string, jest.Mock>)[methodName];
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('does not throw on unknown event types', async () => {
      const supabase = buildSupabaseMock();
      const handlers = buildHandlers();
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await expect(
        service.handle(event('customer.state_changed'), 'wh-x'),
      ).resolves.toBeUndefined();
    });
  });

  describe('idempotency', () => {
    it('skips handler when webhook_id was already processed', async () => {
      const supabase = buildSupabaseMock({ alreadyProcessed: true });
      const handlers = buildHandlers();
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await service.handle(event(POLAR_EVENT_ORDER_PAID), 'wh-dup');

      expect(handlers.orderPaidHandler.handle).not.toHaveBeenCalled();
      // Insert should NOT be called when already processed.
      expect(supabase._fromObj.insert).not.toHaveBeenCalled();
    });

    it('marks processed AFTER handler succeeds', async () => {
      const supabase = buildSupabaseMock();
      const handlers = buildHandlers();
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await service.handle(event(POLAR_EVENT_ORDER_PAID), 'wh-1');

      expect(handlers.orderPaidHandler.handle).toHaveBeenCalledTimes(1);
      expect(supabase._fromObj.insert).toHaveBeenCalledWith({
        webhook_id: 'wh-1',
        event_type: POLAR_EVENT_ORDER_PAID,
      });
    });

    it('does NOT mark processed when handler throws — Polar can retry', async () => {
      const supabase = buildSupabaseMock();
      const handlers = buildHandlers();
      handlers.orderPaidHandler.handle.mockRejectedValue(
        new Error('transient db failure'),
      );
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await expect(
        service.handle(event(POLAR_EVENT_ORDER_PAID), 'wh-fail'),
      ).rejects.toEqual(
        new InternalServerErrorException(WEBHOOK_HANDLER_FAILED),
      );

      // Critical: dedup row must NOT be inserted on failure.
      expect(supabase._fromObj.insert).not.toHaveBeenCalled();
    });

    it('swallows unique-violation race when concurrent retry inserts first', async () => {
      const supabase = buildSupabaseMock({
        insertError: { code: POSTGRES_UNIQUE_VIOLATION },
      });
      const handlers = buildHandlers();
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await expect(
        service.handle(event(POLAR_EVENT_ORDER_PAID), 'wh-race'),
      ).resolves.toBeUndefined();
      expect(handlers.orderPaidHandler.handle).toHaveBeenCalled();
    });

    it('throws on non-unique-violation insert errors', async () => {
      const supabase = buildSupabaseMock({
        insertError: { code: '08006' },
      });
      const handlers = buildHandlers();
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await expect(
        service.handle(event(POLAR_EVENT_ORDER_PAID), 'wh-broken'),
      ).rejects.toEqual(
        new InternalServerErrorException(WEBHOOK_HANDLER_FAILED),
      );
    });

    it('still dispatches when no webhookId is provided (no idempotency)', async () => {
      const supabase = buildSupabaseMock();
      const handlers = buildHandlers();
      const service = new WebhookService(
        supabase as never,
        handlers.orderPaidHandler as never,
        handlers.orderRefundedHandler as never,
        handlers.subscriptionHandler as never,
      );

      await service.handle(event(POLAR_EVENT_ORDER_PAID));

      expect(handlers.orderPaidHandler.handle).toHaveBeenCalledTimes(1);
      expect(supabase._fromObj.insert).not.toHaveBeenCalled();
      expect(supabase._fromObj.select).not.toHaveBeenCalled();
    });
  });
});
