import type { CSSProperties } from 'react';

/** Цвета клеток: спокойное дерево, одинаково читается в светлой и тёмной теме. */
export const BOARD_STYLE: {
  lightSquareStyle: CSSProperties;
  darkSquareStyle: CSSProperties;
  boardStyle: CSSProperties;
} = {
  lightSquareStyle: { backgroundColor: '#ebdcc4' },
  darkSquareStyle: { backgroundColor: '#b38d66' },
  boardStyle: { borderRadius: '6px', overflow: 'hidden' },
};

/** Стрелки: зелёная — лучший ход, красная — сыгранный. */
export const ARROW_BEST = 'rgba(34, 170, 110, 0.9)';
export const ARROW_PLAYED = 'rgba(226, 52, 76, 0.85)';

/** Клетка-подсказка «какой фигурой»: латунная рамка. */
export const HINT_SQUARE: CSSProperties = { boxShadow: 'inset 0 0 0 4px rgba(217, 119, 6, 0.85)' };
