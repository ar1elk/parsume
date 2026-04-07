import Link from 'next/link';
import { ArrowLeft, Book } from 'lucide-react';
import { SDK_NAV } from '@/app/docs/constants';
import { DOCS_ROUTE } from '@/lib/constants';

const BASE_PAGE_LINKS = [
  { href: '#installation', label: 'Installation' },
  { href: '#setup', label: 'Setup' },
  { href: '#parse', label: 'Parse' },
  { href: '#match', label: 'Match' },
  { href: '#gaps', label: 'Gaps' },
  { href: '#score', label: 'Score' },
  { href: '#file-inputs', label: 'File inputs' },
] as const;

const ASYNC_LINK = { href: '#async', label: 'Async usage' } as const;
const ERROR_LINK = {
  href: '#error-handling',
  label: 'Error handling',
} as const;

interface SdkSidebarProps {
  activeSdk: string;
  hasAsync?: boolean;
}

export default function SdkSidebar({ activeSdk, hasAsync }: SdkSidebarProps) {
  const pageLinks = [
    ...BASE_PAGE_LINKS,
    ...(hasAsync ? [ASYNC_LINK] : []),
    ERROR_LINK,
  ];
  return (
    <nav className="space-y-6">
      <Link
        href={DOCS_ROUTE}
        className="inline-flex min-h-[44px] items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to quickstart
      </Link>

      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Book aria-hidden="true" className="h-4 w-4" />
          SDK Reference
        </h3>
        <ul className="space-y-1">
          {SDK_NAV.map((sdk) => (
            <li key={sdk.href}>
              <Link
                href={sdk.href}
                className={`block rounded-md px-3 py-2 text-sm transition-colors ${
                  sdk.label === activeSdk
                    ? 'bg-primary/10 font-medium text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {sdk.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold">On this page</h3>
        <ul className="space-y-1">
          {pageLinks.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="block px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
