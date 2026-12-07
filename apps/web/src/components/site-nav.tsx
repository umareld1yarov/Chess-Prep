'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PERSPECTIVE_TEXT } from '@/lib/perspective';

const LINKS = [
  PERSPECTIVE_TEXT.self,
  { path: '/train', navLabel: 'Тренировка' },
  { path: '/vs', navLabel: 'Я против соперника' },
  PERSPECTIVE_TEXT.opponent,
];

export function SiteNav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const account = signedIn
    ? { path: '/account', label: 'Мои аккаунты' }
    : { path: '/login', label: 'Войти' };
  return (
    <nav className="border-b border-stone-200 bg-white/70">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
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
        <Link
          href={account.path}
          className={cn(
            'ml-auto text-sm underline-offset-4 hover:underline',
            pathname === account.path ? 'text-ink' : 'text-muted',
          )}
        >
          {account.label}
        </Link>
      </div>
    </nav>
  );
}
