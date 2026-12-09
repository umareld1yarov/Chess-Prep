'use client';

import { useEffect } from 'react';
import { addDays, streakDays, trainingDays, type Attempt } from '@chess-prep/engine';
import { localDay } from '@/lib/day';
import { daysLabel } from '@/lib/daily-text';
import { initHistory, useHistory } from '@/lib/training-history';
import { cn } from '@/lib/utils';

/** Сколько последних дней рисуем клетками. */
const DOTS = 14;

/**
 * Серия дней подряд и последние две недели клетками. `server` — история вошедшего,
 * null — гость (история из браузера). Здесь же история подгружается для всей страницы.
 */
export function StreakCard({
  server,
  compact = false,
}: {
  server: Attempt[] | null;
  /** Одной строкой — для карточки в «Моей игре». */
  compact?: boolean;
}) {
  useEffect(() => initHistory(server), [server]);
  const { attempts, ready } = useHistory();
  const today = localDay();
  const days = trainingDays(attempts);
  const byDay = new Map(days.map((d) => [d.day, d]));
  const streak = streakDays(
    days.map((d) => d.day),
    today,
  );
  const todays = byDay.get(today);
  const cells = Array.from({ length: DOTS }, (_, i) => addDays(today, i - DOTS + 1));

  const dots = (
    <div className="flex gap-1" aria-hidden>
      {cells.map((day) => (
        <span
          key={day}
          title={day}
          className={cn(
            'h-3 w-3 rounded-sm',
            byDay.has(day) ? 'bg-felt' : 'bg-stone-200',
            day === today && 'ring-1 ring-felt ring-offset-1 ring-offset-sheet',
          )}
        />
      ))}
    </div>
  );
  const todayText = todays
    ? `Сегодня решено ${todays.solved} из ${todays.total}`
    : 'Сегодня ещё не занимались';

  if (compact) {
    return (
      <div className={cn('grid gap-2 text-sm', !ready && 'invisible')}>
        <p>
          <span className="font-semibold">
            {streak > 0 ? `Серия: ${daysLabel(streak)} подряд` : 'Серии пока нет'}
          </span>
          <span className="text-muted"> · {todayText.toLowerCase()}</span>
        </p>
        {dots}
      </div>
    );
  }
  return (
    <section className="grid gap-3 rounded-xl border border-stone-200 bg-sheet p-5">
      <h2 className="text-base font-semibold">Серия</h2>
      <div className={cn('grid gap-3', !ready && 'invisible')}>
        <p className="flex items-baseline justify-between gap-3">
          {streak > 0 ? (
            <>
              <span className="text-2xl font-semibold">{daysLabel(streak)}</span>
              <span className="text-sm text-muted">подряд</span>
            </>
          ) : (
            <span className="text-lg font-semibold">Начните сегодня</span>
          )}
        </p>
        {dots}
        <p className="text-sm text-muted">{todayText}.</p>
        {!server && (
          <p className="text-xs text-muted">
            Серия хранится в этом браузере — войдите, чтобы не потерять.
          </p>
        )}
      </div>
    </section>
  );
}
