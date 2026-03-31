import { z } from 'zod';
import { TOP_UP_MAX_REQUESTS, TOP_UP_MIN_REQUESTS } from '../consts';

export const topUpWalletSchema = z.object({
  requestCount: z.coerce
    .number({ invalid_type_error: 'Enter a number' })
    .int('Must be a whole number')
    .min(TOP_UP_MIN_REQUESTS, `Minimum ${TOP_UP_MIN_REQUESTS} requests`)
    .max(
      TOP_UP_MAX_REQUESTS,
      `Maximum ${TOP_UP_MAX_REQUESTS.toLocaleString()} requests`,
    ),
});

export type TopUpWalletFormValues = z.infer<typeof topUpWalletSchema>;
