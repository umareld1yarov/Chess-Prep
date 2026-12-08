'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Chessboard, type Arrow } from 'react-chessboard';
import type { Color } from '@chess-prep/engine';
import { applyMove } from '@/lib/analysis/board-input';
import { fenAfter, goTo, playMove, type Variation } from '@/lib/analysis/variation';
import { EngineLines } from './engine-lines';
import { EvalBar } from './eval-bar';
import { MoveList } from './move-list';
import { PromotionPicker } from './promotion-picker';
import { BOARD_STYLE } from '@/lib/board-style';
import { useBoardInput } from './use-board-input';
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

  const input = useBoardInput(fen, (move) => {
    const played = applyMove(fen, move);
    if (played) play(played.san);
  });

  const best = lines[0]?.uci[0];
  const showHints = variation.cursor === 0 && hintArrows.length > 0;
  const arrows: Arrow[] = showHints
    ? hintArrows
    : best
      ? [{ startSquare: best.slice(0, 2), endSquare: best.slice(2, 4), color: BLUE }]
      : [];
  const changed = variation.moves.join(' ') !== initial.moves.join(' ');

  return (
    <div className="@container">
      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,520px)_1fr] @3xl:items-start">
        <div className="flex w-full max-w-[520px] gap-1.5">
          <EvalBar line={lines[0]} orientation={orientation} />
          <div className="relative aspect-square min-w-0 flex-1">
            <Chessboard
              options={{
                ...BOARD_STYLE,
                id,
                position: fen,
                boardOrientation: orientation,
                onPieceDrop: input.onPieceDrop,
                onSquareClick: input.onSquareClick,
                squareStyles: input.squareStyles,
                arrows,
                allowDrawingArrows: false,
              }}
            />
            {input.promotion && (
              <PromotionPicker
                color={input.promotion.color}
                onChoose={input.choosePromotion}
                onCancel={input.cancelPromotion}
              />
            )}
          </div>
        </div>
        <div className="grid gap-3">
          {children}
          <EngineLines fen={fen} lines={lines} gameOver={gameOver} onPlay={play} />
          <MoveList startFen={startFen} variation={variation} onGo={onGo} />
          <p className="text-xs text-muted">
            Двигайте фигуры за любую сторону (перетащите или щёлкните фигуру, затем клетку) — движок
            оценит новую позицию. Синяя стрелка — лучший ход по Stockfish.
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
    </div>
  );
}
