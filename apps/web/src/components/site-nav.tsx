'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PERSPECTIVE_TEXT } from '@/lib/perspective';
import { Icon, type IconName } from './icons';

const LINKS: { path: string; label: string; icon: IconName }[] = [
  { path: PERSPECTIVE_TEXT.self.path, label: PERSPECTIVE_TEXT.self.navLabel, icon: 'home' },
  { path: '/train', label: 'Тренировка', icon: 'target' },
  { path: '/vs', label: 'Я против соперника', icon: 'versus' },
  {
    path: PERSPECTIVE_TEXT.opponent.path,
    label: PERSPECTIVE_TEXT.opponent.navLabel,
    icon: 'search',
  },
];

/** Знак: четыре клетки доски — две деревянные, фиолетовая и латунная. */
function Mark() {
  return (
    <span aria-hidden className="grid h-6 w-6 grid-cols-2 overflow-hidden rounded-md">
      <span className="bg-felt" />
      <span className="bg-board-light" />
      <span className="bg-board-dark" />
      <span className="bg-brass" />
    </span>
  );
}

function Logo() {
  return (
    <Link href="/me" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <Mark />
      Chess Prep
    </Link>
  );
}

/**
 * Навигация: на широком экране — колонка слева, на телефоне — полоса сверху
 * с прокручиваемыми вкладками.
 */
export function SiteNav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const account = signedIn
    ? { path: '/account', label: 'Мои аккаунты' }
    : { path: '/login', label: 'Войти' };
  const items = [...LINKS, { ...account, icon: 'user' as const }];
  const active = (path: string) => pathname === path;

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-8 border-r border-stone-200 bg-paper/80 px-4 py-6 backdrop-blur lg:flex">
        <div className="px-3">
          <Logo />
        </div>
        <nav className="grid gap-1" aria-label="Разделы">
          {LINKS.map((l) => (
            <NavItem key={l.path} {...l} active={active(l.path)} />
          ))}
        </nav>
        <div className="mt-auto border-t border-stone-200 pt-4">
          <NavItem {...account} icon="user" active={active(account.path)} />
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-stone-200 bg-paper/90 backdrop-blur lg:hidden">
        <div className="flex items-center px-4 pt-3">
          <Logo />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 py-2" aria-label="Разделы">
          {items.map((l) => (
            <Link
              key={l.path}
              href={l.path}
              aria-current={active(l.path) ? 'page' : undefined}
              className={cn(
                'shrink-0 rounded-full px-3 py-1.5 text-sm whitespace-nowrap',
                active(l.path) ? 'bg-felt-soft font-medium text-ink' : 'text-muted',
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}

function NavItem({
  path,
  label,
  icon,
  active,
}: {
  path: string;
  label: string;
  icon: IconName;
  active: boolean;
}) {
  return (
    <Link
      href={path}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors',
        active
          ? 'bg-felt-soft font-medium text-ink'
          : 'text-muted hover:bg-stone-100 hover:text-ink',
      )}
    >
      <Icon name={icon} className={active ? 'text-felt-dark' : undefined} />
      {label}
    </Link>
  );
}
