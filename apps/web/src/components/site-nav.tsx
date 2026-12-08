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

/** Знак: четыре клетки доски цветами сукна и латуни. */
function Mark() {
  return (
    <span aria-hidden className="grid h-5 w-5 grid-cols-2 overflow-hidden rounded-[4px]">
      <span className="bg-felt" />
      <span className="bg-board-light" />
      <span className="bg-board-light" />
      <span className="bg-brass" />
    </span>
  );
}

export function SiteNav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const account = signedIn
    ? { path: '/account', label: 'Мои аккаунты' }
    : { path: '/login', label: 'Войти' };
  return (
    <nav className="border-b border-stone-200 bg-sheet/80">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/me" className="flex items-center gap-2 font-semibold tracking-tight">
          <Mark />
          Chess Prep
        </Link>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {LINKS.map(({ path, navLabel: label }) => (
            <Link
              key={path}
              href={path}
              className={cn(
                'border-b-2 py-1 text-sm transition-colors',
                pathname === path
                  ? 'border-felt font-medium text-ink'
                  : 'border-transparent text-muted hover:text-ink',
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
