import type { CSSProperties } from 'react';

/** Цвета клеток: классическое дерево — светлое пятно на тёмном интерфейсе. */
export const BOARD_STYLE: {
  lightSquareStyle: CSSProperties;
  darkSquareStyle: CSSProperties;
  boardStyle: CSSProperties;
} = {
  lightSquareStyle: { backgroundColor: '#ecd9b7' },
  darkSquareStyle: { backgroundColor: '#b38960' },
  boardStyle: { borderRadius: '10px', overflow: 'hidden' },
};

/** Стрелки: зелёная — лучший ход, красная — сыгранный. */
export const ARROW_BEST = 'rgba(34, 170, 110, 0.9)';
export const ARROW_PLAYED = 'rgba(226, 52, 76, 0.85)';
