'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PERSPECTIVE_TEXT } from '@/lib/perspective';

const LINKS = [
  PERSPECTIVE_TEXT.self,
  { path: '/vs', navLabel: 'Я против соперника' },
  PERSPECTIVE_TEXT.opponent,
];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav className="border-b border-stone-200 bg-white/70">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3 sm:px-6">
        <span className="font-semibold tracking-tight">Chess Prep</span>
        <div className="flex flex-wrap gap-1">
          {LINKS.map(({ path, navLabel: label }) => (
            <Link
              key={path}
              href={path}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm transition-colors',
                pathname === path ? 'bg-ink text-white' : 'text-muted hover:text-ink',
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
