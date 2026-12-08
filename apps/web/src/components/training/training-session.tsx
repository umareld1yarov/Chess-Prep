'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { TrainingPosition } from '@chess-prep/engine';
import { recordAnswer } from '@/app/train/actions';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Puzzle, type PuzzleResult } from './puzzle';
import { ThreatStep } from './threat-step';

const CELL: Record<PuzzleResult, string> = {
  correct: 'bg-win',
  wrong: 'bg-loss',
  unchecked: 'bg-stone-400',
};

/**
 * Ход сессии полосой из отрезков: зелёный — решено, красный — нет, серый — ход
 * не успели проверить, акцент — текущая позиция.
 */
function SessionProgress({
  total,
  index,
  answers,
}: {
  total: number;
  index: number;
  answers: PuzzleResult[];
}) {
  const solved = answers.filter((a) => a === 'correct').length;
  return (
    <div className="grid gap-2 text-sm text-muted">
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => {
          const answer = answers[i];
          return (
            <span
              key={i}
              className={cn(
                'h-1.5 flex-1 rounded-full',
                answer ? CELL[answer] : i === index ? 'bg-felt/50' : 'bg-stone-200',
              )}
            />
          );
        })}
      </div>
      <span>
        Позиция {Math.min(index + 1, total)} из {total}, решено {solved}
      </span>
    </div>
  );
}

/** Сессия из нескольких позиций: решаем по одной, в конце — итог. */
export function TrainingSessionView({
  items,
  signedIn,
  checkMode = false,
}: {
  items: TrainingPosition[];
  signedIn: boolean;
  /** «Проверка перед ходом»: сначала найти ответ соперника на ход из партии. */
  checkMode?: boolean;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<PuzzleResult[]>([]);
  // Увидел ли угрозу соперника в каждой позиции (режим проверки).
  const [threats, setThreats] = useState<boolean[]>([]);
  const [, startTransition] = useTransition();
  const current = items[index];
  const answered = answers.length > index;
  const threat = checkMode && threats.length <= index ? current?.threat : undefined;

  const onAnswer = (result: PuzzleResult) => {
    setAnswers((prev) => [...prev, result]);
    // Непроверенный ход не пишем в повторение: позиция просто останется к решению.
    if (signedIn && current && result !== 'unchecked') {
      startTransition(async () => {
        await recordAnswer({ positionId: current.id, correct: result === 'correct' });
      });
    }
  };

  if (!current) {
    const solved = answers.filter((a) => a === 'correct').length;
    const seen = threats.filter(Boolean).length;
    return (
      <div className="grid gap-3 py-4">
        <p className="text-xl font-semibold">
          {checkMode && threats.length > 0
            ? `Угрозу соперника вы увидели в ${seen} из ${threats.length}, лучший ход нашли в ${solved}.`
            : `Готово: решено ${solved} из ${answers.length}.`}
        </p>
        <p className="text-sm text-muted">
          {signedIn
            ? 'Нерешённые позиции вернутся через несколько минут, решённые — через день, потом реже.'
            : 'Войдите, чтобы позиции возвращались на повторение в нужный день.'}
        </p>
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
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <SessionProgress total={items.length} index={index} answers={answers} />
      {threat ? (
        <ThreatStep
          key={`threat-${current.id}`}
          position={current}
          threat={threat}
          onDone={(seen) => setThreats((prev) => [...prev, seen])}
        />
      ) : (
        <Puzzle key={current.id} position={current} onAnswer={onAnswer} />
      )}
      {answered && (
        <Button className="w-fit" onClick={() => setIndex((i) => i + 1)}>
          {index + 1 < items.length ? 'Следующая позиция' : 'Итог'}
        </Button>
      )}
    </div>
  );
}
