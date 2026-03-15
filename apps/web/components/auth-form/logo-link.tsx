import Link from 'next/link';
import { Terminal } from 'lucide-react';

export default function LogoLink() {
  return (
    <Link href="/" className="mx-auto mb-4 flex items-center gap-2">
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
