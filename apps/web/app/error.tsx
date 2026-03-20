'use client';

import Link from 'next/link';
import { HOME_ENDPOINT } from '@/lib/constants';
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

export default function GlobalError({ reset }: ErrorPageProps) {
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
            An unexpected error occurred. Please try again.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center gap-3">
          <Button onClick={reset}>Try again</Button>
          <Button variant="outline" asChild>
            <Link href={HOME_ENDPOINT}>Go home</Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
