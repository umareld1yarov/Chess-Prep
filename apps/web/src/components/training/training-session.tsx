'use client';

import type { NextLink } from '@/lib/training-next';
import { useEffect, useState, useTransition } from 'react';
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
import type { PuzzleResult } from './puzzle';
import { ResolvedPuzzle } from './resolved-puzzle';
import { SessionEnd } from './session-end';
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
  record = true,
  onFinish,
}: {
  /** Сессия дошла до итога (отметка «сделано» в подготовке к сопернику). */
  onFinish?: () => void;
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
  /**
   * Писать ли ответы в историю и повторение. Нет — для позиций не из ваших партий
   * (подготовка к сопернику): это не ваши ошибки, повторять их по расписанию не нужно.
   */
  record?: boolean;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<PuzzleResult[]>([]);
  // Увидел ли угрозу соперника в каждой позиции (позиции с шагом перед задачей).
  const [threats, setThreats] = useState<(boolean | null)[]>([]);
  // Нерешённые с первого раза — ещё раз в конце сессии (один раз, без записи: в повторение
  // они уже ушли на завтра).
  const [retries, setRetries] = useState<TrainingPosition[]>([]);
  const [, startTransition] = useTransition();
  const queue = [...items, ...retries];
  const current = queue[index];
  const isRetry = index >= items.length;
  const itemStep = isRetry ? undefined : daily ? (daily.steps[index] ?? undefined) : step;
  const answered = answers.length > index;
  const pending = itemStep && threats.length <= index;
  const threat = pending ? (itemStep === 'idea' ? current?.idea : current?.threat) : undefined;

  const onAnswer = (result: PuzzleResult) => {
    setAnswers((prev) => [...prev, result]);
    // Без шага «увидел угрозу» — пустая отметка: отметки идут по номерам позиций.
    setThreats((prev) => (prev.length <= index ? [...prev, null] : prev));
    // Непроверенный ход не пишем ни в повторение, ни в историю: позиция останется к решению.
    if (!current || result === 'unchecked' || isRetry) return;
    if (result === 'wrong') setRetries((prev) => [...prev, current]);
    if (!record) return;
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
    return (
      <>
        <Finished onFinish={onFinish} />
        <SessionEnd
          answers={answers.slice(0, items.length)}
          threats={threats}
          step={step}
          daily={daily}
          signedIn={signedIn}
          next={next}
          record={record}
          onMore={() => {
            setIndex(0);
            setAnswers([]);
            setThreats([]);
            setRetries([]);
            router.refresh();
          }}
        />
      </>
    );
  }

  const reason = daily?.reasons[index];
  const label = isRetry
    ? 'Ещё раз: в первый раз не получилось'
    : reason && daily && reasonLabel(reason, daily.habit, current.playedAt, current.habit?.family);
  return (
    <div className="grid gap-4">
      <SessionProgress total={queue.length} index={index} answers={answers} />
      {label && (
        <p className="w-fit rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
          {label}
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
        <ResolvedPuzzle
          key={`${current.id}-${index}`}
          position={current}
          onAnswer={onAnswer}
          {...(itemStep === 'idea' &&
            current.idea && { prompt: 'Как защититься от угрозы соперника? Найдите лучший ход.' })}
        />
      )}
      {answered && (
        <Button className="w-fit" onClick={() => setIndex((i) => i + 1)}>
          {index + 1 < queue.length ? 'Следующая позиция' : 'Итог'}
        </Button>
      )}
    </div>
  );
}

/** Сообщает один раз, что сессия дошла до итога. Ничего не рисует. */
function Finished({ onFinish }: { onFinish: (() => void) | undefined }) {
  useEffect(() => onFinish?.(), [onFinish]);
  return null;
}
