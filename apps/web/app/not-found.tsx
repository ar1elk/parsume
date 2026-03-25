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
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <FileQuestion
            aria-hidden="true"
            className="mx-auto mb-2 h-10 w-10 text-muted-foreground"
          />
          <CardTitle>Page not found</CardTitle>
          <CardDescription>
            The page you&apos;re looking for doesn&apos;t exist or has been
            moved.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Button asChild>
            <Link href={HOME_ENDPOINT}>Go home</Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
