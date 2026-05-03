import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { TypedSupabaseClient } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { errorMessage } from 'src/helpers';
import {
  POLAR_EVENT_ORDER_PAID,
  POLAR_EVENT_ORDER_REFUNDED,
  POLAR_EVENT_SUBSCRIPTION_ACTIVE,
  POLAR_EVENT_SUBSCRIPTION_CANCELED,
  POLAR_EVENT_SUBSCRIPTION_CREATED,
  POLAR_EVENT_SUBSCRIPTION_REVOKED,
  POLAR_EVENT_SUBSCRIPTION_UNCANCELED,
  POLAR_EVENT_SUBSCRIPTION_UPDATED,
  WEBHOOK_HANDLER_FAILED,
} from './billing.constants';
import { OrderPaidHandler } from './handlers/order-paid.handler';
import { OrderRefundedHandler } from './handlers/order-refunded.handler';
import { SubscriptionHandler } from './handlers/subscription.handler';
import type { PolarWebhookEvent } from './webhook.types';

const POSTGRES_UNIQUE_VIOLATION = '23505';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: TypedSupabaseClient,
    private readonly orderPaidHandler: OrderPaidHandler,
    private readonly orderRefundedHandler: OrderRefundedHandler,
    private readonly subscriptionHandler: SubscriptionHandler,
  ) {}

  async handle(event: PolarWebhookEvent, webhookId?: string): Promise<void> {
    // Cheap pre-check: skip work if a previous successful delivery already
    // recorded this webhook_id. The authoritative dedup happens AFTER the
    // handler runs, so a failed handler will not block Polar's retry.
    if (webhookId && (await this.alreadyProcessed(webhookId))) {
      this.logger.debug(
        { webhookId, type: event.type },
        'Webhook already processed — skipping',
      );
      return;
    }

    try {
      await this.dispatch(event);
    } catch (err) {
      this.logger.error(
        { err: errorMessage(err), type: event.type, webhookId },
        'Polar webhook handler failed',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }

    // Mark processed only after the handler succeeded. If the insert race-loses
    // to a concurrent retry, swallow the unique violation — the other delivery
    // already committed the work.
    if (webhookId) {
      await this.markProcessed(webhookId, event.type);
    }
  }

  private async dispatch(event: PolarWebhookEvent): Promise<void> {
    switch (event.type) {
      case POLAR_EVENT_ORDER_PAID:
        await this.orderPaidHandler.handle(event.data);
        return;
      case POLAR_EVENT_ORDER_REFUNDED:
        await this.orderRefundedHandler.handle(event.data);
        return;
      case POLAR_EVENT_SUBSCRIPTION_CREATED:
      case POLAR_EVENT_SUBSCRIPTION_ACTIVE:
      case POLAR_EVENT_SUBSCRIPTION_UPDATED:
      case POLAR_EVENT_SUBSCRIPTION_UNCANCELED:
        await this.subscriptionHandler.upsert(event.data);
        return;
      case POLAR_EVENT_SUBSCRIPTION_CANCELED:
        // Soft cancel — keep access until current_period_end.
        await this.subscriptionHandler.upsert(event.data);
        return;
      case POLAR_EVENT_SUBSCRIPTION_REVOKED:
        // Hard cutoff — downgrade to UNPAID + revoke API keys.
        await this.subscriptionHandler.revoke(event.data);
        return;
      default:
        this.logger.debug(
          { type: event.type },
          'Unhandled Polar webhook event',
        );
    }
  }

  private async alreadyProcessed(webhookId: string): Promise<boolean> {
    const { count, error } = await this.supabase
      .from('polar_webhook_events')
      .select('webhook_id', { count: 'exact', head: true })
      .eq('webhook_id', webhookId);

    if (error) {
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
    return (count ?? 0) > 0;
  }

  private async markProcessed(
    webhookId: string,
    eventType: string,
  ): Promise<void> {
    const { error } = await this.supabase
      .from('polar_webhook_events')
      .insert({ webhook_id: webhookId, event_type: eventType });

    if (!error) return;
    // Concurrent retry committed first — handler ran twice but both succeeded;
    // just log the race and move on.
    if (error.code === POSTGRES_UNIQUE_VIOLATION) {
      this.logger.debug(
        { webhookId, type: eventType },
        'Webhook dedup row inserted concurrently — race resolved',
      );
      return;
    }
    throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
  }
}
