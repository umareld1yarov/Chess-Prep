'use client';

import { Chess } from 'chess.js';
import { useMemo, useState } from 'react';
import type { Color } from '@chess-prep/engine';
import { StaticBoard, type BoardArrow } from '@/components/analysis/static-board';
import { figurine, figurineText } from '@/lib/figurine';
import { cn } from '@/lib/utils';

/** Последний ход на доске — латунью, как подсказки. */
const LAST_MOVE = 'rgba(196, 148, 52, 0.85)';
const NAV =
  'rounded-md border border-stone-200 bg-sheet px-3 py-1.5 text-sm tabular-nums hover:bg-stone-50 disabled:pointer-events-none disabled:opacity-40';

/** Позиции линии: FEN до и после каждого хода и стрелки ходов. */
function positions(moves: readonly string[]): { fens: string[]; arrows: BoardArrow[] } {
  const chess = new Chess();
  const fens = [chess.fen()];
  const arrows: BoardArrow[] = [];
  for (const san of moves) {
    const m = chess.move(san);
    fens.push(chess.fen());
    arrows.push({ startSquare: m.from, endSquare: m.to, color: LAST_MOVE });
  }
  return { fens, arrows };
}

/**
 * Линия ходов на доске: вперёд-назад кнопками или стрелками клавиатуры, ход списком,
 * под доской — зачем сделан текущий ход.
 */
export function LineViewer({
  id,
  moves,
  comments = [],
  orientation,
  initialPly = 0,
  empty,
}: {
  id: string;
  moves: readonly string[];
  /** Пояснение к ходу с тем же номером. */
  comments?: readonly (string | undefined)[];
  orientation: Color;
  initialPly?: number;
  /** Текст до первого хода. */
  empty?: string;
}) {
  const { fens, arrows } = useMemo(() => positions(moves), [moves]);
  const [ply, setPly] = useState(initialPly);
  const go = (p: number) => setPly(Math.max(0, Math.min(moves.length, p)));
  const note = ply > 0 ? comments[ply - 1] : empty;
  const last = arrows[ply - 1];

  return (
    <div
      className="grid gap-3 outline-none"
      tabIndex={0}
      aria-label="Линия ходов: стрелки влево и вправо — назад и вперёд"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(ply - 1);
        else if (e.key === 'ArrowRight') go(ply + 1);
        else return;
        e.preventDefault();
      }}
    >
      <div className="w-full max-w-[480px]">
        <StaticBoard
          id={id}
          fen={fens[ply] ?? fens[0] ?? ''}
          orientation={orientation}
          arrows={last ? [last] : []}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          className={NAV}
          onClick={() => go(0)}
          disabled={ply === 0}
          aria-label="В начало"
        >
          «
        </button>
        <button
          type="button"
          className={NAV}
          onClick={() => go(ply - 1)}
          disabled={ply === 0}
          aria-label="Назад"
        >
          ←
        </button>
        <button
          type="button"
          className={NAV}
          onClick={() => go(ply + 1)}
          disabled={ply === moves.length}
          aria-label="Вперёд"
        >
          →
        </button>
        <button
          type="button"
          className={NAV}
          onClick={() => go(moves.length)}
          disabled={ply === moves.length}
          aria-label="В конец"
        >
          »
        </button>
      </div>
      <ol className="flex max-w-[480px] flex-wrap gap-x-1 gap-y-0.5 text-sm">
        {moves.map((san, i) => (
          <li key={i} className="flex items-center">
            {i % 2 === 0 && <span className="mr-0.5 text-muted tabular-nums">{i / 2 + 1}.</span>}
            <button
              type="button"
              onClick={() => go(i + 1)}
              className={cn(
                'rounded px-1 py-0.5',
                ply === i + 1
                  ? 'bg-felt-soft font-medium text-ink'
                  : 'text-stone-700 hover:bg-stone-100',
                comments[i] &&
                  ply !== i + 1 &&
                  'underline decoration-brass/60 decoration-dotted underline-offset-4',
              )}
            >
              {figurine(san)}
            </button>
          </li>
        ))}
      </ol>
      {note && (
        <p className="max-w-[480px] rounded-lg bg-stone-50 px-3 py-2 text-[15px] leading-relaxed text-stone-700">
          {ply > 0 && (
            <span className="font-semibold text-ink">
              {Math.ceil(ply / 2)}
              {ply % 2 === 1 ? '. ' : '… '}
              {figurine(moves[ply - 1] ?? '')}
              {' — '}
            </span>
          )}
          {figurineText(note)}
        </p>
      )}
    </div>
  );
}
