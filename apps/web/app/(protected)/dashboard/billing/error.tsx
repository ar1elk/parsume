'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function BillingError({ reset }: ErrorPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <AlertCircle
            aria-hidden="true"
            className="mx-auto mb-2 h-10 w-10 text-destructive"
          />
          <CardTitle>Something went wrong</CardTitle>
          <CardDescription>
            We couldn&apos;t load billing information. The server may be
            temporarily unavailable.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Button onClick={reset}>Try again</Button>
        </CardFooter>
      </Card>
    </main>
  );
}
