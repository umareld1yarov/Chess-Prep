import Link from 'next/link';
import type { OpeningStyle } from '@/content/openings';
import { cn } from '@/lib/utils';
import { STYLE_LABEL, STYLE_TEXT } from './guide-labels';

/** На телефоне — короткие подписи, чтобы переключатель влез в одну строку. */
const OPTIONS: { value: OpeningStyle | null; label: string; short: string }[] = [
  { value: null, label: 'Все', short: 'Все' },
  { value: 'attack', label: STYLE_LABEL.attack, short: 'Атака' },
  { value: 'solid', label: STYLE_LABEL.solid, short: 'Надёжно' },
];

/** Стиль игры — переключатель: «Все · Атаковать, как Таль · Играть надёжно» и что он значит. */
export function StyleSwitch({
  style,
  href,
}: {
  style: OpeningStyle | null;
  href: (extra: Record<string, string>) => string;
}) {
  return (
    <div className="grid gap-2">
      <div
        role="radiogroup"
        aria-label="Стиль игры"
        className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-stone-200 bg-sheet p-1"
      >
        {OPTIONS.map(({ value, label, short }) => {
          const active = style === value;
          return (
            <Link
              key={label}
              href={href(value ? { style: value } : {})}
              role="radio"
              aria-checked={active}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm transition-colors',
                active ? 'bg-felt font-medium text-white' : 'text-stone-700 hover:bg-stone-100',
              )}
            >
              <span className="sm:hidden">{short}</span>
              <span className="hidden sm:inline">{label}</span>
            </Link>
          );
        })}
      </div>
      <p className="text-sm text-muted">
        {style ? STYLE_TEXT[style] : 'Все дебюты. Выберите стиль — останутся только подходящие.'}
      </p>
    </div>
  );
}
