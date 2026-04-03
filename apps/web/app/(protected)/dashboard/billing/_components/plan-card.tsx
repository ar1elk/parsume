'use client';

import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

interface PlanCardProps {
  name: string;
  price: string;
  period: string;
  features: string[];
  popular?: boolean;
  isCurrent: boolean;
  isUpgrade: boolean;
  isDowngrade: boolean;
  isPending: boolean;
  checkoutLoading: boolean;
  downgradeLoading: boolean;
  onCheckout: () => void;
  onDowngrade: () => void;
}

export default function PlanCard({
  name,
  price,
  period,
  features,
  popular,
  isCurrent,
  isUpgrade,
  isDowngrade,
  isPending,
  checkoutLoading,
  downgradeLoading,
  onCheckout,
  onDowngrade,
}: PlanCardProps) {
  return (
    <Card
      className={cn(
        'relative flex flex-col',
        popular
          ? 'border-primary bg-card shadow-lg shadow-primary/10'
          : 'border-border bg-card',
      )}
    >
      {popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            Most Popular
          </span>
        </div>
      )}

      <CardHeader className="text-center">
        <CardTitle className="text-xl">
          {name}
          {isCurrent && (
            <Badge variant="default" className="ml-2 text-xs">
              Current
            </Badge>
          )}
          {isPending && (
            <Badge variant="secondary" className="ml-2 text-xs">
              Pending
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          {period === '/month' ? 'Billed monthly' : period}
        </CardDescription>
        <div className="mt-4">
          <span className="text-4xl font-bold">{price}</span>
          <span className="text-muted-foreground">
            {period !== 'no credit card' ? period : ''}
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        <ul className="space-y-3">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-3">
              <Check
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-primary"
              />
              <span className="text-sm text-muted-foreground">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter>
        {isCurrent ? (
          <Button className="w-full" variant="outline" disabled>
            Current Plan
          </Button>
        ) : isPending ? (
          <Button className="w-full" variant="outline" disabled>
            Pending Downgrade
          </Button>
        ) : isUpgrade ? (
          <Button
            className="w-full"
            variant={popular ? 'default' : 'outline'}
            onClick={onCheckout}
            disabled={checkoutLoading}
          >
            {checkoutLoading ? <Spinner /> : 'Upgrade'}
          </Button>
        ) : isDowngrade ? (
          <Button
            className="w-full"
            variant="outline"
            onClick={onDowngrade}
            disabled={downgradeLoading}
          >
            {downgradeLoading ? <Spinner /> : 'Downgrade'}
          </Button>
        ) : (
          <Button className="w-full" variant="outline" disabled>
            {name}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
