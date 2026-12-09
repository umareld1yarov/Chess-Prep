'use client';

import { streakDays, trainingDays, weakestTheme, type MotifGroup } from '@chess-prep/engine';
import { localDay } from '@/lib/day';
import { daysLabel } from '@/lib/daily-text';
import { FOCUS_LABEL, type TrainingFocus } from '@/lib/training-focus';
import { useHistory } from '@/lib/training-history';

/** Темы, по которым подсказываем «над чем ещё поработать». */
const SUMMARY_THEMES: TrainingFocus[] = ['hanging', 'tactics', 'mate', 'blunders', 'endgame'];

/** Итог дня после тренировки на сегодня: решено за день, главная тема, серия дней. */
export function DaySummary({ habit }: { habit: MotifGroup | null }) {
  const { attempts } = useHistory();
  const today = localDay();
  const todays = attempts.filter((a) => a.day === today);
  const stat = trainingDays(todays)[0];
  const streak = streakDays(
    trainingDays(attempts).map((d) => d.day),
    today,
  );
  const weak = weakestTheme(todays, SUMMARY_THEMES) as TrainingFocus | null;
  if (!stat) return null;
  return (
    <div className="grid gap-2 rounded-lg border border-felt/30 bg-felt-soft p-4">
      <p className="text-lg font-semibold">
        Сегодня решено {stat.solved} из {stat.total}
        {habit && <>, главная тема — {FOCUS_LABEL[habit]}</>}.
      </p>
      <p className="text-sm text-stone-700">
        {streak > 1
          ? `Серия: ${daysLabel(streak)} подряд. Завтра — новая тренировка, не прерывайте серию.`
          : 'Первый день серии. Загляните завтра — тренировка соберётся заново из повторов и свежих партий.'}
        {weak && weak !== habit && ` Труднее всего сегодня давались: ${FOCUS_LABEL[weak]}.`}
      </p>
    </div>
  );
}
