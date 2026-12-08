'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Chess } from 'chess.js';
import { Chessboard, type Arrow, type PieceDropHandlerArgs } from 'react-chessboard';
import type { Color } from '@chess-prep/engine';
import { fenAfter, goTo, playMove, type Variation } from '@/lib/analysis/variation';
import { EngineLines } from './engine-lines';
import { EvalBar } from './eval-bar';
import { MoveList } from './move-list';
import { BOARD_STYLE } from '@/lib/board-style';
import { useEngineLines } from './use-engine-lines';

const BLUE = 'rgba(37, 99, 235, 0.75)';

/**
 * Доска анализа: ходы за обе стороны, свой вариант поверх показанного,
 * оценка и лучшие линии Stockfish в браузере для каждой позиции.
 */
export function AnalysisBoard({
  id,
  startFen,
  initial,
  orientation,
  hintArrows = [],
  children,
}: {
  id: string;
  startFen: string;
  initial: Variation;
  orientation: Color;
  /** Стрелки в стартовой позиции (лучший ход и ход из партии) вместо стрелки движка. */
  hintArrows?: Arrow[];
  children?: ReactNode;
}) {
  const [variation, setVariation] = useState(initial);
  const fen = fenAfter(startFen, variation.moves, variation.cursor);
  const { lines, gameOver } = useEngineLines(fen);
  const onGo = useCallback((step: number) => setVariation((v) => goTo(v, step)), []);
  const play = useCallback((san: string) => setVariation((v) => playMove(v, san)), []);

  const onPieceDrop = ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) => {
    if (!targetSquare) return false;
    try {
      const move = new Chess(fen).move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
      play(move.san);
      return true;
    } catch {
      return false;
    }
  };

  const best = lines[0]?.uci[0];
  const showHints = variation.cursor === 0 && hintArrows.length > 0;
  const arrows: Arrow[] = showHints
    ? hintArrows
    : best
      ? [{ startSquare: best.slice(0, 2), endSquare: best.slice(2, 4), color: BLUE }]
      : [];
  const changed = variation.moves.join(' ') !== initial.moves.join(' ');

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,520px)_1fr] md:items-start">
      <div className="flex w-full max-w-[520px] gap-1.5">
        <EvalBar line={lines[0]} orientation={orientation} />
        <div className="aspect-square min-w-0 flex-1">
          <Chessboard
            options={{
              ...BOARD_STYLE,
              id,
              position: fen,
              boardOrientation: orientation,
              onPieceDrop,
              arrows,
              allowDrawingArrows: false,
            }}
          />
        </div>
      </div>
      <div className="grid gap-3">
        {children}
        <EngineLines fen={fen} lines={lines} gameOver={gameOver} onPlay={play} />
        <MoveList startFen={startFen} variation={variation} onGo={onGo} />
        <p className="text-xs text-muted">
          Двигайте фигуры за любую сторону — движок оценит новую позицию. Синяя стрелка — лучший ход
          по Stockfish.
          {changed && (
            <>
              {' '}
              <button
                type="button"
                className="underline hover:text-ink"
                onClick={() => setVariation(initial)}
              >
                Вернуть линию движка
              </button>
            </>
          )}
        </p>
        <p className="text-[11px] text-muted">
          Анализ —{' '}
          <a className="underline" href="https://stockfishchess.org">
            Stockfish
          </a>{' '}
          в вашем браузере (GPL-3.0,{' '}
          <a className="underline" href="https://github.com/nmrugg/stockfish.js">
            исходники
          </a>
          ).
        </p>
      </div>
    </div>
  );
}
