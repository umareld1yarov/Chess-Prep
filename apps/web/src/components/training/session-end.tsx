'use client';

import Link from 'next/link';
import type { NextLink } from '@/lib/training-next';
import { Button } from '@/components/ui/button';
import { DaySummary } from './day-summary';
import type { PuzzleResult } from './puzzle';
import type { StepMode } from './threat-step';
import type { DailyPlan } from './training-session';

/**
 * Итог сессии: решено с первого раза (повтор в конце сессии не считается), угрозы,
 * когда позиции вернутся и куда дальше.
 */
export function SessionEnd({
  answers,
  threats,
  step,
  daily,
  signedIn,
  next,
  onMore,
  record = true,
}: {
  /** Ответы с первого раза — без повторов в конце сессии. */
  answers: PuzzleResult[];
  threats: (boolean | null)[];
  step?: StepMode | undefined;
  daily?: DailyPlan | undefined;
  signedIn: boolean;
  next?: NextLink[] | undefined;
  onMore: () => void;
  /** Ответы не записываются (подготовка к сопернику) — без обещаний повторения. */
  record?: boolean;
}) {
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
            : `Готово: с первого раза решено ${solved} из ${answers.length}.`}
        </p>
      )}
      {daily && seenAll.length > 0 && (
        <p className="text-sm">
          Проверка перед ходом: угрозу соперника вы увидели в {seen} из {seenAll.length}.
        </p>
      )}
      {record && (
        <p className="text-sm text-muted">
          {signedIn
            ? 'Нерешённые позиции вернутся завтра, решённые — через день, потом всё реже.'
            : 'Войдите, чтобы позиции возвращались на повторение в нужный день.'}
        </p>
      )}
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
        <Button className="w-fit" onClick={onMore}>
          Ещё позиции
        </Button>
      )}
    </div>
  );
}
