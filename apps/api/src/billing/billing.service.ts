import { Injectable, NotImplementedException } from '@nestjs/common';
import { BILLING_NOT_CONFIGURED } from './billing.constants';

/**
 * Placeholder billing service.
 * Payment processor has not been decided yet.
 * All methods throw NotImplementedException until a processor is chosen.
 */
@Injectable()
export class BillingService {
  createCheckoutSession(): never {
    throw new NotImplementedException(BILLING_NOT_CONFIGURED);
  }

  createPortalSession(): never {
    throw new NotImplementedException(BILLING_NOT_CONFIGURED);
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  createWalletTopUpSession(requestCount: number): never {
    throw new NotImplementedException(BILLING_NOT_CONFIGURED);
  }
}
