import { describe, expect, it } from 'vitest';
import { arrowPath, center, placement } from './board-geometry';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const arrow = (from: string, to: string) => ({ startSquare: from, endSquare: to, color: 'red' });

describe('board-geometry', () => {
  it('FEN → ряды сверху вниз, пустые клетки — пустые строки', () => {
    const rows = placement(START);
    expect(rows).toHaveLength(8);
    expect(rows[0]?.join('')).toBe('rnbqkbnr');
    expect(rows[4]).toEqual(Array(8).fill(''));
  });

  it('центр клетки с учётом разворота доски', () => {
    expect(center('a1', 'white')).toEqual({ x: 0.5, y: 7.5 });
    expect(center('a1', 'black')).toEqual({ x: 7.5, y: 0.5 });
    expect(center('h8', 'white')).toEqual({ x: 7.5, y: 0.5 });
  });

  it('прямая стрелка не доходит до центра клетки, ход коня — буквой Г', () => {
    expect(arrowPath(arrow('e2', 'e4'), 'white', 1 / 8)).toBe('M4.5,6.5 L4.5,4.625');
    // g1–f3: длинная сторона по вертикали — сначала вверх, потом в сторону.
    expect(arrowPath(arrow('g1', 'f3'), 'white', 1 / 8)).toBe('M6.5,7.5 L6.5,5.5 L5.625,5.5');
    expect(arrowPath(arrow('e2', 'e2'), 'white', 1 / 8)).toBe('');
  });
});
