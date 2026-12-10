'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PERSPECTIVE_TEXT } from '@/lib/perspective';
import type { Theme } from '@/lib/theme';
import { Icon, type IconName } from './icons';
import { ThemeToggle } from './theme-toggle';

const LINKS: { path: string; label: string; icon: IconName }[] = [
  { path: PERSPECTIVE_TEXT.self.path, label: PERSPECTIVE_TEXT.self.navLabel, icon: 'home' },
  { path: '/train', label: 'Тренировка', icon: 'target' },
  { path: '/openings', label: 'Дебюты', icon: 'book' },
  { path: '/vs', label: 'Я против соперника', icon: 'versus' },
  {
    path: PERSPECTIVE_TEXT.opponent.path,
    label: PERSPECTIVE_TEXT.opponent.navLabel,
    icon: 'search',
  },
];

/** Знак: четыре клетки доски — две деревянные, зелёная и латунная. */
function Mark() {
  return (
    <span aria-hidden className="grid h-5 w-5 grid-cols-2 overflow-hidden rounded">
      <span className="bg-felt" />
      <span className="bg-board-light" />
      <span className="bg-board-dark" />
      <span className="bg-brass" />
    </span>
  );
}

function Logo() {
  return (
    <Link href="/me" className="flex items-center gap-2.5 font-semibold tracking-tight">
      <Mark />
      Chess Prep
    </Link>
  );
}

/**
 * Навигация: на широком экране — колонка слева, на телефоне — полоса сверху
 * с прокручиваемыми вкладками.
 */
export function SiteNav({ signedIn, theme }: { signedIn: boolean; theme: Theme }) {
  const pathname = usePathname();
  const account = signedIn
    ? { path: '/account', label: 'Профиль' }
    : { path: '/login', label: 'Войти' };
  const items = [...LINKS, { ...account, icon: 'user' as const }];
  // Вложенные страницы (/vs/drill) подсвечивают свой раздел; «/» — только сама главная.
  const active = (path: string) =>
    pathname === path || (path !== '/' && pathname.startsWith(`${path}/`));

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-8 border-r border-stone-200 bg-sheet px-4 py-6 lg:flex">
        <div className="px-3">
          <Logo />
        </div>
        <nav className="grid gap-1" aria-label="Разделы">
          {LINKS.map((l) => (
            <NavItem key={l.path} {...l} active={active(l.path)} />
          ))}
        </nav>
        <div className="mt-auto grid gap-3 border-t border-stone-200 pt-4">
          <NavItem {...account} icon="user" active={active(account.path)} />
          <ThemeToggle initial={theme} />
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-stone-200 bg-sheet lg:hidden">
        <div className="flex items-center justify-between gap-4 px-4 pt-3">
          <Logo />
          <div className="w-44">
            <ThemeToggle initial={theme} />
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 py-2" aria-label="Разделы">
          {items.map((l) => (
            <Link
              key={l.path}
              href={l.path}
              aria-current={active(l.path) ? 'page' : undefined}
              className={cn(
                'shrink-0 rounded-md px-3 py-1.5 text-sm whitespace-nowrap',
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
        'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
        active
          ? 'bg-felt-soft font-medium text-ink'
          : 'text-muted hover:bg-stone-100 hover:text-ink',
      )}
    >
      <Icon name={icon} className={cn('h-[18px] w-[18px]', active ? 'text-felt' : undefined)} />
      {label}
    </Link>
  );
}
