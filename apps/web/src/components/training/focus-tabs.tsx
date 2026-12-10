import Link from 'next/link';
import { minutesLabel } from '@/lib/daily-text';
import { plural } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TrainingFocus } from '@/lib/training-focus';
import { ScrollToActive } from './scroll-to-active';

/** «На сегодня» — тренировка, собранная сама (без ?focus), «Все позиции» — ?focus=all. */
export type TabFocus = TrainingFocus | 'all' | 'today';
type Tab = { focus: TabFocus; label: string };

/**
 * Темы группами — по тому, что игрок тренирует: как думать над ходом, тактика, где уходят
 * очки, стадия партии. «На сегодня» — отдельно сверху, «Все позиции» — внизу.
 */
const GROUPS: { title: string; tabs: Tab[]; bot?: boolean }[] = [
  {
    title: 'Как думать над ходом',
    tabs: [
      { focus: 'check', label: 'Проверка перед ходом' },
      { focus: 'idea', label: 'Что хочет соперник?' },
      { focus: 'gift', label: 'Подарки соперника' },
    ],
  },
  {
    title: 'Тактика',
    tabs: [
      { focus: 'hanging', label: 'Фигуры без защиты' },
      { focus: 'tactics', label: 'Вилки и связки' },
      { focus: 'mate', label: 'Мат' },
      { focus: 'sacrifice', label: 'Жертвы' },
    ],
  },
  {
    title: 'Где уходят очки',
    tabs: [
      { focus: 'blunders', label: 'Зевки' },
      { focus: 'time', label: 'Цейтнот' },
      { focus: 'convert', label: 'Упущенный перевес' },
    ],
    bot: true,
  },
  {
    title: 'Стадия партии',
    tabs: [
      { focus: 'opening', label: 'Дебют' },
      { focus: 'middlegame', label: 'Миттельшпиль' },
      { focus: 'endgame', label: 'Эндшпиль' },
    ],
  },
];

const ITEM =
  'flex shrink-0 items-center justify-between gap-3 rounded-md border px-3 py-1.5 text-sm whitespace-nowrap transition-colors lg:border-transparent';

/**
 * Переключатель темы тренировки. На широком экране — «На сегодня» карточкой сверху и темы
 * группами в отдельных блоках, на телефоне — прокручиваемая лента без заголовков.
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
  const href = (focus: TabFocus) => {
    const params = new URLSearchParams(baseQuery);
    if (focus !== 'today') params.set('focus', focus);
    // Тренировка на сегодня — по всем дебютам.
    else params.delete('opening');
    return `/train?${params.toString()}`;
  };
  const tab = ({ focus, label }: Tab) => {
    const active = current === focus;
    const empty = counts[focus] === 0;
    return (
      <Link
        key={focus}
        href={href(focus)}
        aria-current={active ? 'page' : undefined}
        className={cn(
          ITEM,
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
  };
  const today = current === 'today';
  return (
    <nav
      aria-label="Тема тренировки"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:gap-3 lg:overflow-visible lg:p-0"
    >
      <Link
        href={href('today')}
        aria-current={today ? 'page' : undefined}
        className={cn(
          'flex shrink-0 items-center gap-3 rounded-lg border px-3 py-1.5 text-sm whitespace-nowrap transition-colors lg:grid lg:gap-0.5 lg:px-4 lg:py-3',
          today
            ? 'border-felt bg-felt text-white'
            : 'border-felt/40 bg-felt-soft text-ink hover:border-felt',
        )}
      >
        <span className="font-semibold lg:text-[15px]">На сегодня</span>
        <span className={cn('text-xs', today ? 'text-white/80' : 'text-muted')}>
          {counts.today} {plural(counts.today, ['позиция', 'позиции', 'позиций'])} ·{' '}
          {minutesLabel(counts.today)}
        </span>
      </Link>
      {GROUPS.map((g) => (
        <div
          key={g.title}
          className="contents lg:grid lg:gap-0.5 lg:rounded-xl lg:border lg:border-stone-200 lg:bg-sheet lg:p-2"
        >
          <p className="hidden px-3 pt-1 pb-1.5 text-[13px] font-semibold text-stone-800 lg:block">
            {g.title}
          </p>
          {g.tabs.map(tab)}
          {g.bot && (
            <Link
              href={`/train/convert${baseQuery ? `?${baseQuery}` : ''}`}
              className={cn(
                ITEM,
                'border-stone-200 text-stone-700 hover:bg-stone-50 hover:text-ink',
              )}
            >
              Доведи до победы
              <span className="text-xs text-muted">с ботом →</span>
            </Link>
          )}
        </div>
      ))}
      <div className="contents lg:block lg:px-1">{tab({ focus: 'all', label: 'Все позиции' })}</div>
      <ScrollToActive />
    </nav>
  );
}
