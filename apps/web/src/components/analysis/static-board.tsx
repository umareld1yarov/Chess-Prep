'use client';

import type { Color } from '@chess-prep/engine';
import type { BoardArrow } from '@/lib/board-geometry';
import { defaultPieces } from 'react-chessboard';
import { arrowPath, FILES, placement } from '@/lib/board-geometry';
import { BOARD_STYLE } from '@/lib/board-style';

export type { BoardArrow } from '@/lib/board-geometry';

const LIGHT = BOARD_STYLE.lightSquareStyle.backgroundColor;
const DARK = BOARD_STYLE.darkSquareStyle.backgroundColor;
/** Подписи клеток — как у react-chessboard: на светлой клетке тёмные и наоборот. */
const LABEL_ON_LIGHT = '#B58863';
const LABEL_ON_DARK = '#F0D9B5';
const LABEL = 'pointer-events-none absolute z-[1] text-[13px] leading-none select-none';

/**
 * Позиция для показа: без перетаскивания и обработчиков — клетки, фигуры и стрелки. Полная доска
 * react-chessboard на каждую такую картинку стоила сотен узлов и лишней работы на телефоне.
 */
export function StaticBoard({
  id,
  fen,
  orientation,
  arrows = [],
  coordinates = true,
}: {
  id: string;
  fen: string;
  orientation: Color;
  arrows?: BoardArrow[];
  /** Подписи клеток; на маленьких досках-значках их нет. */
  coordinates?: boolean;
}) {
  let rows = placement(fen);
  if (orientation === 'black') rows = rows.map((r) => [...r].reverse()).reverse();
  const files = orientation === 'white' ? FILES : [...FILES].reverse().join('');
  return (
    <div
      role="img"
      aria-label="Позиция на доске"
      className="relative grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-[6px]"
    >
      {rows.flatMap((row, r) =>
        row.map((piece, c) => {
          const light = (r + c) % 2 === 0;
          const rank = orientation === 'white' ? 8 - r : r + 1;
          const label = { color: light ? LABEL_ON_LIGHT : LABEL_ON_DARK };
          const render = piece
            ? defaultPieces[`${piece === piece.toUpperCase() ? 'w' : 'b'}${piece.toUpperCase()}`]
            : undefined;
          return (
            <div
              key={`${r}-${c}`}
              className="relative"
              style={{ backgroundColor: light ? LIGHT : DARK }}
              data-square={`${files[c]}${rank}`}
            >
              {render?.()}
              {coordinates && c === 0 && (
                <span className={`${LABEL} top-0.5 left-0.5`} style={label}>
                  {rank}
                </span>
              )}
              {coordinates && r === 7 && (
                <span className={`${LABEL} right-1 bottom-px`} style={label}>
                  {files[c]}
                </span>
              )}
            </div>
          );
        }),
      )}
      {arrows.length > 0 && (
        <svg viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 h-full w-full">
          {arrows.map((a, i) => {
            const marker = `${id}-head-${i}`;
            // Две стрелки в одну клетку — короче, чтобы наконечники не слипались.
            const shared = arrows.some((o) => o !== a && o.endSquare === a.endSquare);
            return (
              <g key={marker}>
                <marker
                  id={marker}
                  markerWidth="2"
                  markerHeight="2.5"
                  refX="1.25"
                  refY="1.25"
                  orient="auto"
                >
                  <polygon points="0.3 0, 2 1.25, 0.3 2.5" fill={a.color} />
                </marker>
                <path
                  d={arrowPath(a, orientation, shared ? 1 / 4 : 1 / 8)}
                  fill="none"
                  stroke={a.color}
                  strokeWidth={1 / 5}
                  opacity={0.65}
                  markerEnd={`url(#${marker})`}
                />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
