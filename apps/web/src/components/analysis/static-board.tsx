'use client';

import type { Color } from '@chess-prep/engine';
import { defaultPieces } from 'react-chessboard';
import { BOARD_STYLE } from '@/lib/board-style';

export interface BoardArrow {
  startSquare: string;
  endSquare: string;
  color: string;
}

const FILES = 'abcdefgh';
const LIGHT = BOARD_STYLE.lightSquareStyle.backgroundColor;
const DARK = BOARD_STYLE.darkSquareStyle.backgroundColor;
/** Подписи клеток — как у react-chessboard: на светлой клетке тёмные и наоборот. */
const LABEL_ON_LIGHT = '#B58863';
const LABEL_ON_DARK = '#F0D9B5';
const LABEL = 'pointer-events-none absolute z-[1] text-[13px] leading-none select-none';

/** Фигуры из FEN: ряды сверху вниз (8 → 1), в ряду a → h; пусто — ''. */
function placement(fen: string): string[][] {
  return (fen.split(' ')[0] ?? '')
    .split('/')
    .map((row) =>
      [...row].flatMap((ch) => (/\d/.test(ch) ? Array<string>(Number(ch)).fill('') : [ch])),
    );
}

/** Центр клетки в единицах доски (клетка = 1) с учётом разворота. */
function center(square: string, orientation: Color): { x: number; y: number } {
  const file = FILES.indexOf(square.charAt(0));
  const rank = Number(square.charAt(1)) - 1;
  return orientation === 'white'
    ? { x: file + 0.5, y: 7 - rank + 0.5 }
    : { x: 7 - file + 0.5, y: rank + 0.5 };
}

/** Путь стрелки как у react-chessboard: конец не доходит до центра, ход коня — буквой Г. */
function arrowPath(a: BoardArrow, orientation: Color, shorten: number): string {
  const from = center(a.startSquare, orientation);
  const to = center(a.endSquare, orientation);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const r = Math.hypot(dx, dy);
  if (Math.abs(r - Math.hypot(1, 2)) < 1e-9) {
    const corner = Math.abs(dx) < Math.abs(dy) ? { x: from.x, y: to.y } : { x: to.x, y: from.y };
    const end = {
      x: corner.x + (to.x - corner.x) * (1 - shorten),
      y: corner.y + (to.y - corner.y) * (1 - shorten),
    };
    return `M${from.x},${from.y} L${corner.x},${corner.y} L${end.x},${end.y}`;
  }
  const k = (r - shorten) / r;
  return `M${from.x},${from.y} L${from.x + dx * k},${from.y + dy * k}`;
}

/**
 * Позиция для показа: без перетаскивания и обработчиков — клетки, фигуры и стрелки. Полная доска
 * react-chessboard на каждую такую картинку стоила сотен узлов и лишней работы на телефоне.
 */
export function StaticBoard({
  id,
  fen,
  orientation,
  arrows = [],
}: {
  id: string;
  fen: string;
  orientation: Color;
  arrows?: BoardArrow[];
}) {
  let rows = placement(fen);
  if (orientation === 'black') rows = rows.map((r) => [...r].reverse()).reverse();
  const files = orientation === 'white' ? FILES : [...FILES].reverse().join('');
  return (
    <div
      role="img"
      aria-label="Позиция на доске"
      className="relative grid aspect-square w-full grid-cols-8 overflow-hidden rounded-[6px]"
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
              {c === 0 && (
                <span className={`${LABEL} top-0.5 left-0.5`} style={label}>
                  {rank}
                </span>
              )}
              {r === 7 && (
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
