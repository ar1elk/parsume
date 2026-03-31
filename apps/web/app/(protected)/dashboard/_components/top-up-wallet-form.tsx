'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  TOP_UP_STEP,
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

  function adjustCount(delta: number) {
    const current = form.getValues('requestCount') || 0;
    const next = Math.min(
      Math.max(current + delta, TOP_UP_MIN_REQUESTS),
      TOP_UP_MAX_REQUESTS,
    );
    form.setValue('requestCount', next, { shouldValidate: true });
  }

  return (
    <Form {...form}>
      <form id={TOP_UP_FORM_ID} onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="requestCount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Number of requests</FormLabel>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  disabled={isSubmitting || watchedCount <= TOP_UP_MIN_REQUESTS}
                  onClick={() => adjustCount(-TOP_UP_STEP)}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <FormControl>
                  <Input
                    type="number"
                    min={TOP_UP_MIN_REQUESTS}
                    max={TOP_UP_MAX_REQUESTS}
                    step={1}
                    disabled={isSubmitting}
                    className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    {...field}
                    onKeyDown={(e) => {
                      if (e.key === '.' || e.key === 'e' || e.key === '-') {
                        e.preventDefault();
                      }
                    }}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      field.onChange(isNaN(val) ? '' : val);
                    }}
                  />
                </FormControl>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  disabled={isSubmitting || watchedCount >= TOP_UP_MAX_REQUESTS}
                  onClick={() => adjustCount(TOP_UP_STEP)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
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
