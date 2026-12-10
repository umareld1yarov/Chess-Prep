'use client';

import {
  streakDays,
  themeEffect,
  trainingDays,
  weakestTheme,
  type MotifGroup,
  type ProgressSection,
} from '@chess-prep/engine';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { gamesLine, trainingLine, VERDICT_CLASS, VERDICT_LABEL } from '@/lib/effect-text';
import { cn } from '@/lib/utils';
import { localDay } from '@/lib/day';
import { daysLabel } from '@/lib/daily-text';
import { FOCUS_LABEL, type TrainingFocus } from '@/lib/training-focus';
import { useHistory } from '@/lib/training-history';

/**
 * Темы, по которым подсказываем «над чем ещё поработать», — навыки. «Зевки» сюда не входят:
 * зевок почти каждая позиция дня, и вывод «труднее всего давались зевки» ничего не говорит.
 */
const SUMMARY_THEMES: TrainingFocus[] = [
  'hanging',
  'tactics',
  'mate',
  'gift',
  'convert',
  'endgame',
];

/** Итог дня после тренировки на сегодня: решено за день, главная тема, серия дней. */
export function DaySummary({
  habit,
  section,
}: {
  habit: MotifGroup | null;
  section?: ProgressSection | undefined;
}) {
  const { attempts } = useHistory();
  const today = localDay();
  const todays = attempts.filter((a) => a.day === today);
  const stat = trainingDays(todays)[0];
  const streak = streakDays(
    trainingDays(attempts).map((d) => d.day),
    today,
  );
  const weak = weakestTheme(todays, SUMMARY_THEMES) as TrainingFocus | null;
  // Ссылка в тему с теми же никами в адресе: гость без сохранённых ников иначе потеряет их.
  const params = new URLSearchParams(useSearchParams().toString());
  if (weak) params.set('focus', weak);
  if (!stat) return null;
  const effect = habit ? themeEffect(habit, attempts, section) : null;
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
        {weak && weak !== habit && (
          <>
            {' '}
            Труднее всего сегодня давались:{' '}
            <Link
              href={`/train?${params.toString()}`}
              className="underline underline-offset-4 hover:text-ink"
            >
              {FOCUS_LABEL[weak]}
            </Link>
            .
          </>
        )}
      </p>
      {effect && habit && (
        <div className="grid gap-1 border-t border-felt/20 pt-2 text-sm">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            {FOCUS_LABEL[habit].charAt(0).toUpperCase() + FOCUS_LABEL[habit].slice(1)}: тренировка
            работает?
            <span className={cn('rounded-full px-2 py-0.5 text-xs', VERDICT_CLASS[effect.verdict])}>
              {VERDICT_LABEL[effect.verdict]}
            </span>
          </p>
          <p className="text-stone-700">{trainingLine(effect)}</p>
          <p className="text-stone-700">{gamesLine(effect)}</p>
        </div>
      )}
    </div>
  );
}
