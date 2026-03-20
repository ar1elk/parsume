import Link from 'next/link';
import { Accessibility } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ACCESSIBILITY_ROUTE } from '@/lib/constants';

export default function AccessibilityButton() {
  return (
    <Button
      size="icon"
      variant="default"
      className="fixed bottom-4 right-4 z-50 h-12 w-12 rounded-full shadow-lg"
      asChild
    >
      <Link href={ACCESSIBILITY_ROUTE} aria-label="Accessibility statement">
        <Accessibility className="h-5 w-5" />
      </Link>
    </Button>
  );
}
