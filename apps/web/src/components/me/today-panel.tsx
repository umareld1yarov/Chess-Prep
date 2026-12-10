import type { Attempt, DailySession } from '@chess-prep/engine';
import { StreakCard } from '@/components/training/streak-card';
import { TodayAction } from '@/components/training/today-status';
import { dailyParts, minutesLabel } from '@/lib/daily-text';
import { plural } from '@/lib/format';
import { Panel } from './panel';

/**
 * Одна главная кнопка: тренировка на сегодня собрана сама — повторы, главная привычка,
 * проверка перед ходом и свежие партии. Под ней — серия дней подряд.
 */
export function TodayPanel({
  daily,
  attempts,
  trainHref,
}: {
  daily: DailySession;
  attempts: Attempt[] | null;
  trainHref: string;
}) {
  const n = daily.items.length;
  return (
    <Panel icon="target" iconClass="text-felt" title="Тренировка на сегодня">
      {n > 0 ? (
        <div className="grid gap-3">
          <p className="text-[15px]">
            <span className="font-semibold">
              {n} {plural(n, ['позиция', 'позиции', 'позиций'])} из ваших партий
            </span>
            <span className="text-muted"> · {minutesLabel(n)}</span>
          </p>
          <details className="text-sm text-muted">
            <summary className="w-fit cursor-pointer text-xs select-none hover:text-stone-700">
              Что внутри
            </summary>
            <p className="mt-1">{dailyParts(daily).join(' · ')}</p>
          </details>
          <TodayAction size={n} trainHref={trainHref} />
        </div>
      ) : (
        <p className="text-sm text-muted">
          {daily.total === 0
            ? 'Позиции появятся, когда партии будут разобраны движком.'
            : 'На сегодня всё повторено — загляните завтра или сыграйте партию.'}
        </p>
      )}
      <div className="border-t border-stone-200 pt-3">
        <StreakCard server={attempts} compact />
      </div>
    </Panel>
  );
}
