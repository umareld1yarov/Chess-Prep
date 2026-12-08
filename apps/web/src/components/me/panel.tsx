import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { cn } from '@/lib/utils';

/** Карточка дашборда: иконка, заголовок, справа — ссылка на подробности. */
export function Panel({
  icon,
  iconClass,
  title,
  aside,
  more,
  className,
  children,
}: {
  icon: IconName;
  iconClass?: string;
  title: string;
  aside?: ReactNode;
  more?: { href: string; label: string };
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-5 rounded-2xl border border-stone-200 bg-sheet p-5 sm:p-6',
        className,
      )}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Icon name={icon} className={cn('h-6 w-6 text-felt-dark', iconClass)} />
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <div className="ml-auto flex items-center gap-3 text-sm text-muted">
          {aside}
          {more && (
            <Link
              href={more.href}
              className="inline-flex items-center gap-1 text-felt-dark hover:text-ink"
            >
              {more.label}
              <Icon name="chevron" className="h-4 w-4" />
            </Link>
          )}
        </div>
      </header>
      {children}
    </section>
  );
}

/** «Мало данных» внутри карточки — честно и коротко. */
export function NoData({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted">{children}</p>;
}
