import type { CSSProperties } from 'react';

/** Цвета клеток «демонстрационной доски»: слоновая кость и шалфей под цвет сукна. */
export const BOARD_STYLE: {
  lightSquareStyle: CSSProperties;
  darkSquareStyle: CSSProperties;
  boardStyle: CSSProperties;
} = {
  lightSquareStyle: { backgroundColor: '#e9e6d8' },
  darkSquareStyle: { backgroundColor: '#8fa996' },
  boardStyle: { borderRadius: '6px', overflow: 'hidden' },
};

/** Стрелки: зелёная — лучший ход, красная — сыгранный (цвет флажка часов). */
export const ARROW_BEST = 'rgba(47, 138, 95, 0.85)';
export const ARROW_PLAYED = 'rgba(194, 56, 47, 0.8)';
