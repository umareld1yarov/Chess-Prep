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
  titleHidden = false,
}: {
  icon: IconName;
  iconClass?: string;
  title: string;
  aside?: ReactNode;
  more?: { href: string; label: string };
  className?: string;
  children: ReactNode;
  /** Заголовок уже на странице (подробный раздел): карточка его не повторяет. */
  titleHidden?: boolean;
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-4 rounded-xl border border-stone-200 bg-sheet p-5',
        className,
      )}
    >
      {titleHidden && !aside && !more ? (
        <h2 className="sr-only">{title}</h2>
      ) : (
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {!titleHidden && (
            <Icon name={icon} className={cn('h-[18px] w-[18px] text-muted', iconClass)} />
          )}
          <h2 className={titleHidden ? 'sr-only' : 'text-base font-semibold'}>{title}</h2>
          <div className="ml-auto flex items-center gap-3 text-sm text-muted">
            {aside}
            {more && (
              <Link
                href={more.href}
                className="inline-flex items-center gap-0.5 text-felt hover:text-felt-dark"
              >
                {more.label}
                <Icon name="chevron" className="h-4 w-4" />
              </Link>
            )}
          </div>
        </header>
      )}
      {children}
    </section>
  );
}

/** «Мало данных» внутри карточки — честно и коротко. */
export function NoData({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted">{children}</p>;
}
