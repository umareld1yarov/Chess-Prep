import Link from 'next/link';
import { cn } from '@/lib/utils';
import type { TrainingFocus } from '@/lib/training-focus';

const TABS: { focus: TrainingFocus | 'all'; label: string }[] = [
  { focus: 'all', label: 'Все' },
  { focus: 'blunders', label: 'Зевки' },
  { focus: 'opening', label: 'Дебют' },
  { focus: 'middlegame', label: 'Миттельшпиль' },
  { focus: 'endgame', label: 'Эндшпиль' },
  { focus: 'time', label: 'Цейтнот' },
  { focus: 'hanging', label: 'Фигуры без защиты' },
  { focus: 'tactics', label: 'Вилки и связки' },
  { focus: 'mate', label: 'Мат' },
];

/** Переключатель темы тренировки: все позиции, зевки, фаза, цейтнот или тема ошибки. */
export function FocusTabs({
  current,
  counts,
  baseQuery,
}: {
  current: TrainingFocus | undefined;
  counts: Record<TrainingFocus | 'all', number>;
  /** Ники из адреса (?chesscom=…), к ним добавляется focus. */
  baseQuery: string;
}) {
  return (
    <nav
      aria-label="Тема тренировки"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {TABS.map(({ focus, label }) => {
        const params = new URLSearchParams(baseQuery);
        if (focus !== 'all') params.set('focus', focus);
        const active = (current ?? 'all') === focus;
        const empty = counts[focus] === 0;
        return (
          <Link
            key={focus}
            href={`/train?${params.toString()}`}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'shrink-0 rounded-full px-3 py-1.5 text-sm whitespace-nowrap transition-colors',
              active ? 'bg-felt text-white' : 'bg-stone-200 text-ink hover:bg-stone-300',
              empty && !active && 'pointer-events-none opacity-40',
            )}
          >
            {label}{' '}
            <span className={active ? 'text-stone-300' : 'text-muted'}>{counts[focus]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
