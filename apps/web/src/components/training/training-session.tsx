'use client';

import Link from 'next/link';
import type { NextLink } from '@/lib/training-next';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type {
  DailyReason,
  MotifGroup,
  ProgressSection,
  TrainingPosition,
} from '@chess-prep/engine';
import { recordAnswer } from '@/app/train/actions';
import { Button } from '@/components/ui/button';
import { localDay } from '@/lib/day';
import { reasonLabel } from '@/lib/daily-text';
import { positionThemes } from '@/lib/training-focus';
import { addAttempt } from '@/lib/training-history';
import { DaySummary } from './day-summary';
import { Puzzle, type PuzzleResult } from './puzzle';
import { SessionProgress } from './session-progress';
import { ThreatStep, type StepMode } from './threat-step';

/** Тренировка на сегодня: почему каждая позиция здесь и у каких — шаг «Проверка». */
export interface DailyPlan {
  reasons: DailyReason[];
  steps: ('check' | null)[];
  habit: MotifGroup | null;
  /** Прогресс основного контроля: в итоге дня — «Тренировка работает?» по главной теме. */
  section?: ProgressSection | undefined;
}

/** Сессия из нескольких позиций: решаем по одной, в конце — итог. */
export function TrainingSessionView({
  items,
  signedIn,
  step,
  daily,
  next,
}: {
  items: TrainingPosition[];
  signedIn: boolean;
  /**
   * Шаг перед задачей: «check» — найти ответ соперника на ход из партии,
   * «idea» — найти угрозу соперника, бывшую до хода.
   */
  step?: StepMode;
  daily?: DailyPlan;
  /**
   * Куда дальше после итога — для сессий без повторов (ошибки партии, ошибки недели): там
   * «Ещё позиции» дали бы те же позиции снова.
   */
  next?: NextLink[] | undefined;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<PuzzleResult[]>([]);
  // Увидел ли угрозу соперника в каждой позиции (позиции с шагом перед задачей).
  const [threats, setThreats] = useState<(boolean | null)[]>([]);
  const [, startTransition] = useTransition();
  const current = items[index];
  const itemStep = daily ? (daily.steps[index] ?? undefined) : step;
  const answered = answers.length > index;
  const pending = itemStep && threats.length <= index;
  const threat = pending ? (itemStep === 'idea' ? current?.idea : current?.threat) : undefined;

  const onAnswer = (result: PuzzleResult) => {
    setAnswers((prev) => [...prev, result]);
    // Без шага «увидел угрозу» — пустая отметка: отметки идут по номерам позиций.
    setThreats((prev) => (prev.length <= index ? [...prev, null] : prev));
    // Непроверенный ход не пишем ни в повторение, ни в историю: позиция останется к решению.
    if (!current || result === 'unchecked') return;
    const attempt = {
      day: localDay(),
      correct: result === 'correct',
      themes: positionThemes(current),
    };
    addAttempt(attempt);
    if (signedIn) {
      startTransition(async () => {
        await recordAnswer({ positionId: current.id, ...attempt, daily: Boolean(daily) });
      });
    }
  };

  if (!current) {
    const solved = answers.filter((a) => a === 'correct').length;
    const seenAll = threats.filter((t) => t !== null);
    const seen = seenAll.filter(Boolean).length;
    return (
      <div className="grid gap-3 py-4">
        {daily ? (
          <DaySummary habit={daily.habit} section={daily.section} />
        ) : (
          <p className="text-xl font-semibold">
            {step && seenAll.length > 0
              ? step === 'idea'
                ? `Угрозы соперника вы заметили в ${seen} из ${seenAll.length}, защиту нашли в ${solved}.`
                : `Угрозу соперника вы увидели в ${seen} из ${seenAll.length}, лучший ход нашли в ${solved}.`
              : `Готово: решено ${solved} из ${answers.length}.`}
          </p>
        )}
        {daily && seenAll.length > 0 && (
          <p className="text-sm">
            Проверка перед ходом: угрозу соперника вы увидели в {seen} из {seenAll.length}.
          </p>
        )}
        <p className="text-sm text-muted">
          {signedIn
            ? 'Нерешённые позиции вернутся через несколько минут, решённые — через день, потом реже.'
            : 'Войдите, чтобы позиции возвращались на повторение в нужный день.'}
        </p>
        {next ? (
          <div className="flex flex-wrap gap-2">
            {next.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={
                  n.primary
                    ? 'inline-flex w-fit items-center rounded-lg bg-felt px-4 py-2 text-sm font-medium text-white hover:bg-felt-dark'
                    : 'inline-flex w-fit items-center rounded-lg border border-stone-200 bg-sheet px-4 py-2 text-sm font-medium hover:bg-stone-50'
                }
              >
                {n.label}
              </Link>
            ))}
          </div>
        ) : (
          <Button
            className="w-fit"
            onClick={() => {
              setIndex(0);
              setAnswers([]);
              setThreats([]);
              router.refresh();
            }}
          >
            Ещё позиции
          </Button>
        )}
      </div>
    );
  }

  const reason = daily?.reasons[index];
  return (
    <div className="grid gap-4">
      <SessionProgress total={items.length} index={index} answers={answers} />
      {reason && daily && (
        <p className="w-fit rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
          {reasonLabel(reason, daily.habit, current.playedAt)}
        </p>
      )}
      {threat && itemStep ? (
        <ThreatStep
          key={`threat-${current.id}`}
          position={current}
          threat={threat}
          mode={itemStep}
          onDone={(seen) => setThreats((prev) => [...prev, seen])}
        />
      ) : (
        <Puzzle
          key={current.id}
          position={current}
          onAnswer={onAnswer}
          {...(itemStep === 'idea' &&
            current.idea && { prompt: 'Как защититься от угрозы соперника? Найдите лучший ход.' })}
        />
      )}
      {answered && (
        <Button className="w-fit" onClick={() => setIndex((i) => i + 1)}>
          {index + 1 < items.length ? 'Следующая позиция' : 'Итог'}
        </Button>
      )}
    </div>
  );
}
