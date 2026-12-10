import Link from 'next/link';
import type { OpeningStyle } from '@/content/openings';
import { cn } from '@/lib/utils';
import { STYLE_LABEL, STYLE_TEXT } from './guide-labels';

const OPTIONS: { value: OpeningStyle | null; label: string }[] = [
  { value: null, label: 'Все' },
  { value: 'attack', label: STYLE_LABEL.attack },
  { value: 'solid', label: STYLE_LABEL.solid },
];

/** Стиль игры — переключатель: «Все · Атака · Надёжно» и что он значит. */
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
        {OPTIONS.map(({ value, label }) => {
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
              {label}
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
