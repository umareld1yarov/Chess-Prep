'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { MotifGroup } from '@chess-prep/engine';
import { positionsWord } from '@/lib/format';
import { MOTIF_GROUP_HABIT } from '@/lib/prep-text';
import { readPrep, type PrepMarks } from '@/lib/prep-progress';
import { cn } from '@/lib/utils';

const CARD = 'grid content-start gap-2 rounded-xl border border-stone-200 bg-sheet p-4';
const BUTTON =
  'w-fit rounded-lg bg-felt px-4 py-2 text-sm font-medium text-white hover:bg-felt-dark';

function Done({ at }: { at: number | undefined }) {
  return at ? <span className="text-sm font-medium text-win">✓ Сделано</span> : null;
}

/** Готовность одной строкой: план виден всегда, остальное — по отметкам в браузере. */
function Readiness({ marks, punish }: { marks: PrepMarks; punish: number }) {
  const steps = [
    { label: 'план', done: true },
    { label: `${punish} ${positionsWord(punish)}`, done: Boolean(marks.punish), hidden: !punish },
    { label: 'партия с двойником', done: Boolean(marks.game) },
  ].filter((s) => !s.hidden);
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {steps.map((s) => (
        <span key={s.label} className={cn(s.done ? 'text-win' : 'text-muted')}>
          {s.done ? '✓' : '○'} {s.label}
        </span>
      ))}
    </p>
  );
}

/**
 * Шаги 2 и 3 подготовки: тренировка на его ошибках и партия с двойником.
 * Отметки «сделано» — в браузере (`lib/prep-progress.ts`), на неделю.
 */
export function PrepSteps({
  prepKey,
  punishHref,
  punishCount,
  habit,
  gameHref,
  position,
}: {
  prepKey: string;
  punishHref: string;
  punishCount: number;
  habit: MotifGroup | null;
  gameHref: string | null;
  /** Где показать: строка готовности сверху или карточки шагов. */
  position: 'readiness' | 'steps';
}) {
  const [marks, setMarks] = useState<PrepMarks>({});
  useEffect(() => setMarks(readPrep(prepKey)), [prepKey]);
  if (position === 'readiness') return <Readiness marks={marks} punish={punishCount} />;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className={CARD}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-semibold">Накажите его ошибки</h3>
          <Done at={marks.punish} />
        </div>
        {punishCount > 0 ? (
          <>
            <p className="text-sm text-stone-700">
              {punishCount} {positionsWord(punishCount)} из его партий: он ошибся — ваш ход.
              {habit && (
                <>
                  {' '}
                  Чаще всего он <b>{MOTIF_GROUP_HABIT[habit]}</b>.
                </>
              )}
            </p>
            <Link href={punishHref} className={BUTTON}>
              {marks.punish ? 'Ещё раз' : 'Начать'}
            </Link>
          </>
        ) : (
          <p className="text-sm text-muted">
            Позиции появятся, когда его партии будут разобраны — кнопка «Разобрать» выше.
          </p>
        )}
      </div>
      <div className={CARD}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-semibold">Сыграйте с его двойником</h3>
          <Done at={marks.game} />
        </div>
        <p className="text-sm text-stone-700">
          Бот играет его дебюты, тратит время и ошибается, как он.
        </p>
        {gameHref ? (
          <Link href={gameHref} className={BUTTON}>
            Сыграть
          </Link>
        ) : (
          <p className="text-sm text-muted">Мало его партий, чтобы собрать двойника.</p>
        )}
      </div>
    </div>
  );
}
