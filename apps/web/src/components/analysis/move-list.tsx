'use client';

import { useEffect } from 'react';
import { moveLabels, type Variation } from '@/lib/analysis/variation';
import { figurine } from '@/lib/figurine';
import { cn } from '@/lib/utils';

const NAV =
  'h-9 w-10 rounded-lg bg-stone-200 text-sm hover:bg-stone-300 disabled:opacity-40 disabled:hover:bg-stone-200';

/** Ходы варианта: клик по ходу, кнопки ⏮◀▶⏭ и стрелки клавиатуры ← →. */
export function MoveList({
  startFen,
  variation,
  onGo,
}: {
  startFen: string;
  variation: Variation;
  onGo: (step: number) => void;
}) {
  const { moves, cursor } = variation;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') onGo(cursor - 1);
      if (e.key === 'ArrowRight') onGo(cursor + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cursor, onGo]);

  return (
    <div className="grid gap-2">
      {moves.length === 0 ? (
        <p className="text-sm text-muted">Сделайте ход на доске за любую сторону.</p>
      ) : (
        <p className="flex flex-wrap gap-1 text-sm">
          {moveLabels(startFen, moves).map((label, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onGo(i + 1)}
              className={cn(
                'rounded px-1 hover:bg-stone-200',
                cursor === i + 1 && 'bg-felt text-white hover:bg-felt',
              )}
            >
              {figurine(label)}
            </button>
          ))}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" className={NAV} onClick={() => onGo(0)} disabled={cursor === 0}>
          ⏮
        </button>
        <button
          type="button"
          className={NAV}
          onClick={() => onGo(cursor - 1)}
          disabled={cursor === 0}
        >
          ◀
        </button>
        <button
          type="button"
          className={NAV}
          onClick={() => onGo(cursor + 1)}
          disabled={cursor >= moves.length}
        >
          ▶
        </button>
        <button
          type="button"
          className={NAV}
          onClick={() => onGo(moves.length)}
          disabled={cursor >= moves.length}
        >
          ⏭
        </button>
      </div>
    </div>
  );
}
