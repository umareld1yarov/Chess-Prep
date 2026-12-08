'use client';

import type { Color } from '@chess-prep/engine';
import { Chessboard } from 'react-chessboard';
import { BOARD_STYLE } from '@/lib/board-style';

export interface BoardArrow {
  startSquare: string;
  endSquare: string;
  color: string;
}

/** Позиция для показа: без перетаскивания, только стрелки. */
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
  return (
    <Chessboard
      options={{
        ...BOARD_STYLE,
        id,
        position: fen,
        boardOrientation: orientation,
        arrows,
        allowDragging: false,
        allowDrawingArrows: false,
        showNotation: true,
      }}
    />
  );
}
