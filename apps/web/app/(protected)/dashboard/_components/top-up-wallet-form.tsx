'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  topUpWalletSchema,
  type TopUpWalletFormValues,
} from './top-up-wallet-schema';
import {
  TOP_UP_FORM_ID,
  TOP_UP_MIN_REQUESTS,
  TOP_UP_MAX_REQUESTS,
} from '../consts';

interface TopUpWalletFormProps {
  overageCostPerRequest: number;
  isSubmitting: boolean;
  onSubmit: (values: TopUpWalletFormValues) => Promise<void>;
}

export default function TopUpWalletForm({
  overageCostPerRequest,
  isSubmitting,
  onSubmit,
}: TopUpWalletFormProps) {
  const form = useForm<TopUpWalletFormValues>({
    resolver: zodResolver(topUpWalletSchema),
    defaultValues: { requestCount: TOP_UP_MIN_REQUESTS },
  });

  const watchedCount = form.watch('requestCount');
  const isValidCount =
    typeof watchedCount === 'number' &&
    !isNaN(watchedCount) &&
    watchedCount >= TOP_UP_MIN_REQUESTS &&
    watchedCount <= TOP_UP_MAX_REQUESTS;

  const estimatedCost = isValidCount
    ? (watchedCount * overageCostPerRequest).toFixed(2)
    : '--';

  return (
    <Form {...form}>
      <form id={TOP_UP_FORM_ID} onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="requestCount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Number of requests</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={TOP_UP_MIN_REQUESTS}
                  max={TOP_UP_MAX_REQUESTS}
                  step={1}
                  disabled={isSubmitting}
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Estimated cost: ${estimatedCost}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}
