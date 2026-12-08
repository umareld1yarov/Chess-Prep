'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { TrainingPosition } from '@chess-prep/engine';
import { recordAnswer } from '@/app/train/actions';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Puzzle } from './puzzle';

/**
 * Ход сессии клетками, как на доске: латунь — решено, красный — нет, рамка — текущая.
 */
function SessionProgress({
  total,
  index,
  answers,
}: {
  total: number;
  index: number;
  answers: boolean[];
}) {
  const solved = answers.filter(Boolean).length;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-4 w-4 rounded-[3px]',
              i < answers.length ? (answers[i] ? 'bg-brass' : 'bg-loss') : 'bg-stone-300',
              i === index &&
                i >= answers.length &&
                'ring-2 ring-felt ring-offset-1 ring-offset-paper',
            )}
          />
        ))}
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
}: {
  items: TrainingPosition[];
  signedIn: boolean;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [, startTransition] = useTransition();
  const current = items[index];
  const answered = answers.length > index;

  const onAnswer = (correct: boolean) => {
    setAnswers((prev) => [...prev, correct]);
    if (signedIn && current) {
      startTransition(async () => {
        await recordAnswer({ positionId: current.id, correct });
      });
    }
  };

  if (!current) {
    const solved = answers.filter(Boolean).length;
    return (
      <div className="grid gap-3">
        <p className="text-lg font-medium">
          Готово: решено {solved} из {answers.length}.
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
      <Puzzle key={current.id} position={current} onAnswer={onAnswer} />
      {answered && (
        <Button className="w-fit" onClick={() => setIndex((i) => i + 1)}>
          {index + 1 < items.length ? 'Следующая позиция' : 'Итог'}
        </Button>
      )}
    </div>
  );
}
