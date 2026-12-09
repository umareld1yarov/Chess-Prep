import Link from 'next/link';
import type { RatingGoal } from '@chess-prep/db';
import { plural } from '@/lib/format';
import type { GoalProgress as Progress } from '@/lib/rating-goal';
import { signed } from './labels';

const daysLabel = (n: number) => `${n} ${plural(n, ['день', 'дня', 'дней'])}`;

/** Путь к цели: сейчас, сколько осталось, полоса «старт → цель» и темп. */
export function GoalProgress({ goal, p }: { goal: RatingGoal; p: Progress }) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-4xl font-semibold tabular-nums">{p.current}</span>
        <span className="text-muted">
          {p.reached ? 'Цель достигнута — пора ставить следующую.' : `осталось ${p.remaining}`}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={goal.startRating}
        aria-valuemax={goal.target}
        aria-valuenow={p.current}
        aria-label={`Рейтинг ${p.current} на пути от ${goal.startRating} к ${goal.target}`}
        className="h-2.5 overflow-hidden rounded-full bg-stone-100"
      >
        <div
          className={`h-full rounded-full ${p.reached ? 'bg-win' : 'bg-felt'}`}
          style={{ width: `${Math.max(p.share * 100, p.share > 0 ? 2 : 0)}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-muted tabular-nums">
        <span>старт {goal.startRating}</span>
        <span>цель {goal.target}</span>
      </div>
      <p className="text-sm text-muted">
        {p.days === 0 && p.gained === 0
          ? 'Цель поставлена сегодня. Рейтинг обновляется после каждой партии.'
          : `С начала цели ${signed(p.gained)} за ${daysLabel(p.days)}.`}{' '}
        {!p.reached && (
          <>
            Быстрее всего рейтинг растёт, когда меньше зевков, — задачи на неделю в{' '}
            <Link href="/me" className="text-felt underline underline-offset-2">
              «Моей игре»
            </Link>
            .
          </>
        )}
      </p>
    </div>
  );
}
