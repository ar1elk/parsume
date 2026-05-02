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
    if (webhookId) {
      const alreadyProcessed = await this.markProcessed(webhookId, event.type);
      if (alreadyProcessed) {
        this.logger.debug(
          { webhookId, type: event.type },
          'Webhook already processed — skipping',
        );
        return;
      }
    }

    try {
      switch (event.type) {
        case POLAR_EVENT_ORDER_PAID:
          await this.orderPaidHandler.handle(event.data);
          break;
        case POLAR_EVENT_ORDER_REFUNDED:
          await this.orderRefundedHandler.handle(event.data);
          break;
        case POLAR_EVENT_SUBSCRIPTION_CREATED:
        case POLAR_EVENT_SUBSCRIPTION_ACTIVE:
        case POLAR_EVENT_SUBSCRIPTION_UPDATED:
        case POLAR_EVENT_SUBSCRIPTION_UNCANCELED:
          await this.subscriptionHandler.upsert(event.data);
          break;
        case POLAR_EVENT_SUBSCRIPTION_CANCELED:
          // Soft cancel — keep access until current_period_end.
          await this.subscriptionHandler.upsert(event.data);
          break;
        case POLAR_EVENT_SUBSCRIPTION_REVOKED:
          // Hard cutoff — downgrade to UNPAID.
          await this.subscriptionHandler.revoke(event.data);
          break;
        default:
          this.logger.debug(
            { type: event.type },
            'Unhandled Polar webhook event',
          );
      }
    } catch (err) {
      this.logger.error(
        { err: errorMessage(err), type: event.type, webhookId },
        'Polar webhook handler failed',
      );
      throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
    }
  }

  /**
   * Inserts the webhook_id into the dedup table.
   * Returns true if the event was already processed (insert hit the unique
   * constraint), false if this is a fresh delivery.
   */
  private async markProcessed(
    webhookId: string,
    eventType: string,
  ): Promise<boolean> {
    const { error } = await this.supabase
      .from('polar_webhook_events')
      .insert({ webhook_id: webhookId, event_type: eventType });
    if (!error) return false;
    // 23505 = unique_violation in Postgres → already processed.
    if (error.code === '23505') return true;
    throw new InternalServerErrorException(WEBHOOK_HANDLER_FAILED);
  }
}
