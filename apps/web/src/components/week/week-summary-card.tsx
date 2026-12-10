'use client';

import { useEffect } from 'react';
import { weekTraining, type Attempt, type WeekGames } from '@chess-prep/engine';
import { localDay } from '@/lib/day';
import { ofPositionsLabel } from '@/lib/format';
import { initHistory, useHistory } from '@/lib/training-history';
import { cn } from '@/lib/utils';
import { gamesWord, scoreText, trainedDaysText, weekVerdict } from '@/lib/week-text';

const WEEKDAY = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });
const dayName = (day: string) => WEEKDAY.format(new Date(`${day}T12:00:00`));

/**
 * Неделя в двух цифрах: партии со счётом и дни с тренировкой (история — с сервера
 * у вошедшего или из браузера у гостя), под ними — итог одной фразой.
 */
export function WeekSummaryCard({ week, server }: { week: WeekGames; server: Attempt[] | null }) {
  useEffect(() => initHistory(server), [server]);
  const { attempts, ready } = useHistory();
  const training = weekTraining(attempts, localDay());
  const trained = training.days.filter((d) => d.trained).length;
  return (
    <section className="grid gap-5 rounded-xl border border-stone-200 bg-sheet p-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid content-start gap-1">
          <p className="text-sm text-muted">Партии</p>
          <p className="text-3xl font-semibold tabular-nums">{week.games}</p>
          <p className="text-sm text-muted">
            {week.games > 0
              ? `${gamesWord(week.games)} · ${scoreText(week.wins, week.draws, week.losses)}`
              : 'за неделю не сыграно'}
          </p>
        </div>
        <div className={cn('grid content-start gap-2', !ready && 'invisible')}>
          <p className="text-sm text-muted">Тренировка</p>
          <p className="text-3xl font-semibold tabular-nums">{trainedDaysText(trained)}</p>
          <ol className="flex gap-1.5" aria-label="Дни недели с тренировкой">
            {training.days.map((d) => (
              <li key={d.day} className="grid justify-items-center gap-1">
                <span
                  className={cn(
                    'h-5 w-5 rounded',
                    d.trained ? 'bg-felt' : 'border border-stone-200 bg-stone-100',
                  )}
                  title={d.trained ? 'занимались' : 'не занимались'}
                />
                <span className="text-[11px] text-muted">{dayName(d.day)}</span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">
            {training.attempts > 0
              ? `Решено ${training.solved} из ${ofPositionsLabel(training.attempts)}`
              : 'Позиций не решали'}
          </p>
        </div>
      </div>
      <p className={cn('border-t border-stone-200 pt-4 font-medium', !ready && 'invisible')}>
        {weekVerdict(week.games, trained)}
      </p>
    </section>
  );
}
