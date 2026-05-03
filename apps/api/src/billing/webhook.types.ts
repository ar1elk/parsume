import type { validateEvent } from '@polar-sh/sdk/webhooks';

/**
 * The validated webhook event returned by Polar's `validateEvent` helper.
 * Uses the SDK's union of all supported payload types.
 */
export type PolarWebhookEvent = ReturnType<typeof validateEvent>;

/**
 * Minimal shape we read from a Polar Order. Defined locally because
 * @polar-sh/sdk does not re-export its component types from the main entry.
 * Mirrors the SDK's `Order` for the fields we touch — including the
 * widened metadata union, which the SDK preserves even though our checkout
 * code only ever writes strings.
 */
export type PolarMetadataValue = string | number | boolean;
export interface PolarOrder {
  id: string;
  status: string;
  netAmount: number;
  billingReason: string;
  productId: string | null;
  customer: { externalId?: string | null };
  metadata: Record<string, PolarMetadataValue>;
}

/**
 * Minimal shape we read from a Polar Subscription. Mirrors the SDK's
 * `Subscription` for the fields we touch.
 */
export interface PolarSubscription {
  id: string;
  status: string;
  productId: string;
  customerId: string;
  customer: { externalId?: string | null };
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
}
