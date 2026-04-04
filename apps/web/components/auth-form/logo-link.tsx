import Link from 'next/link';
import { Braces } from 'lucide-react';
import { HOME_ENDPOINT } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface LogoLinkProps {
  className?: string;
}

export default function LogoLink({ className }: LogoLinkProps) {
  return (
    <Link
      href={HOME_ENDPOINT}
      className={cn('flex items-center gap-2', className)}
    >
      <Braces aria-hidden="true" className="h-6 w-6 text-primary" />
      <span className="text-lg font-semibold">Parsume</span>
    </Link>
  );
}
