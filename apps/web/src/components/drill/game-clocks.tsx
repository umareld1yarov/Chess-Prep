'use client';

import type { TimeHabits } from '@chess-prep/engine';
import type { TimeControlOption } from '@/lib/bot/clock';
import { cn } from '@/lib/utils';

const SHOW_TENTHS_MS = 10_000;

/** 185 000 мс → «3:05»; меньше 10 секунд — с десятыми: «0:07.4». */
export function clockText(ms: number): string {
  if (ms < SHOW_TENTHS_MS) return `0:0${(Math.floor(ms / 100) / 10).toFixed(1)}`;
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Часы одной стороны: имя и остаток; идущие — выделены, в цейтноте — латунью. */
export function ClockFace({
  name,
  ms,
  running,
  low,
}: {
  name: string;
  ms: number;
  running: boolean;
  low: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="truncate text-sm text-muted">{name}</span>
      <span
        className={cn(
          'rounded-md border px-3 py-1 font-mono text-lg font-semibold tabular-nums transition-colors',
          running ? 'border-felt bg-felt-soft text-ink' : 'border-stone-200 bg-sheet text-muted',
          low && 'border-amber-500 bg-amber-50 text-amber-800',
        )}
      >
        {clockText(ms)}
      </span>
    </div>
  );
}

/** Как бот тратит время — одной фразой под выбором контроля. */
export function habitsLine(habits: TimeHabits, name: string, harder: boolean): string {
  if (harder) return 'Время делит ровно и в цейтноте почти не ошибается.';
  if (!habits.fromGames) {
    return 'Время тратит как обычный игрок: мало партий с часами, чтобы знать привычки.';
  }
  const share = Math.round(habits.troubleShare * 100);
  const errors = habits.troubleErrors.toFixed(1).replace('.', ',');
  return (
    `Время тратит как ${name}: в цейтноте в ${share}% партий` +
    (!habits.errorsFromGames
      ? `, а ошибки в цейтноте — как у обычного игрока: в ${errors} раза чаще.`
      : habits.troubleErrors >= 1.2
        ? `, ошибается там в ${errors} раза чаще.`
        : ', ошибается там не чаще.')
  );
}

/** Выбор контроля до начала партии; часы пойдут после вашего первого хода. */
export function TimeControlPicker({
  options,
  value,
  onChange,
  locked,
  note,
}: {
  options: TimeControlOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  /** Партия идёт — контроль не меняется. */
  locked: boolean;
  note: string;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Контроль">
        {options.map((o) => (
          <button
            key={o.value ?? 'none'}
            type="button"
            disabled={locked && o.value !== value}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-md border px-2.5 py-1 text-sm transition-colors disabled:opacity-40',
              o.value === value
                ? 'border-felt bg-felt-soft font-medium text-felt'
                : 'border-stone-200 text-muted hover:bg-stone-100 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">
        {value
          ? `Часы пойдут после вашего первого хода. ${note}`
          : 'Без часов: думайте сколько нужно.'}
      </p>
    </div>
  );
}
