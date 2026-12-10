import Link from 'next/link';
import { cn } from '@/lib/utils';
import type { TrainingFocus } from '@/lib/training-focus';
import { ScrollToActive } from './scroll-to-active';

/** «На сегодня» — тренировка, собранная сама (без ?focus), «Все позиции» — ?focus=all. */
export type TabFocus = TrainingFocus | 'all' | 'today';
type Tab = { focus: TabFocus; label: string };

/** Темы группами: по виду ошибки, по фазе партии, по тактической теме. */
const GROUPS: { title: string | null; tabs: Tab[] }[] = [
  {
    title: null,
    tabs: [
      { focus: 'today', label: 'На сегодня' },
      { focus: 'all', label: 'Все позиции' },
      { focus: 'blunders', label: 'Зевки' },
      { focus: 'time', label: 'Цейтнот' },
    ],
  },
  {
    title: 'Привычка',
    tabs: [
      { focus: 'idea', label: 'Что хочет соперник?' },
      { focus: 'check', label: 'Проверка перед ходом' },
      { focus: 'gift', label: 'Подарки соперника' },
    ],
  },
  {
    title: 'Фаза партии',
    tabs: [
      { focus: 'opening', label: 'Дебют' },
      { focus: 'middlegame', label: 'Миттельшпиль' },
      { focus: 'endgame', label: 'Эндшпиль' },
    ],
  },
  {
    title: 'Что упустили',
    tabs: [
      { focus: 'hanging', label: 'Фигуры без защиты' },
      { focus: 'tactics', label: 'Вилки и связки' },
      { focus: 'mate', label: 'Мат' },
      { focus: 'sacrifice', label: 'Жертвы' },
      { focus: 'convert', label: 'Упущенный перевес' },
    ],
  },
];

/**
 * Переключатель темы тренировки. На широком экране — список с группами в левой колонке,
 * на телефоне — прокручиваемая лента без заголовков групп.
 */
export function FocusTabs({
  current,
  counts,
  baseQuery,
}: {
  current: TabFocus | null;
  counts: Record<TabFocus, number>;
  /** Ники из адреса (?chesscom=…), к ним добавляется focus. */
  baseQuery: string;
}) {
  return (
    <nav
      aria-label="Тема тренировки"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:gap-4 lg:overflow-visible lg:p-0"
    >
      {GROUPS.map((g) => (
        <div key={g.title ?? 'main'} className="contents lg:grid lg:gap-0.5">
          {g.title && (
            <p className="hidden px-3 pb-1 text-xs font-medium text-muted lg:block">{g.title}</p>
          )}
          {g.tabs.map(({ focus, label }) => {
            const params = new URLSearchParams(baseQuery);
            if (focus !== 'today') params.set('focus', focus);
            // Тренировка на сегодня — по всем дебютам.
            else params.delete('opening');
            const active = current === focus;
            const empty = counts[focus] === 0;
            return (
              <Link
                key={focus}
                href={`/train?${params.toString()}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center justify-between gap-3 rounded-md border px-3 py-1.5 text-sm whitespace-nowrap transition-colors lg:border-transparent lg:py-2',
                  active
                    ? 'border-felt bg-felt-soft font-medium text-ink'
                    : 'border-stone-200 text-stone-700 hover:bg-stone-50 hover:text-ink',
                  empty && !active && 'pointer-events-none opacity-40',
                )}
              >
                {label}
                <span className={cn('text-xs tabular-nums', active ? 'text-felt' : 'text-muted')}>
                  {counts[focus]}
                </span>
              </Link>
            );
          })}
        </div>
      ))}
      <div className="contents lg:grid lg:gap-0.5">
        <p className="hidden px-3 pb-1 text-xs font-medium text-muted lg:block">Против бота</p>
        <Link
          href={`/train/convert${baseQuery ? `?${baseQuery}` : ''}`}
          className="flex shrink-0 items-center justify-between gap-3 rounded-md border border-stone-200 px-3 py-1.5 text-sm whitespace-nowrap text-stone-700 transition-colors hover:bg-stone-50 hover:text-ink lg:border-transparent lg:py-2"
        >
          Доведи до победы
          <span className="text-xs text-muted" aria-hidden>
            →
          </span>
        </Link>
      </div>
      <ScrollToActive />
    </nav>
  );
}
