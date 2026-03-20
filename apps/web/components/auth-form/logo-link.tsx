import Link from 'next/link';
import { Terminal } from 'lucide-react';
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
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
        <Terminal
          aria-hidden="true"
          className="h-4 w-4 text-primary-foreground"
        />
      </div>
      <span className="font-semibold">Cheetah-Res</span>
    </Link>
  );
}
