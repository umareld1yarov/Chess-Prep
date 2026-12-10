import { describe, expect, it } from 'vitest';
import { fenAfter, goTo, legalPrefix, moveLabels, playMove } from './variation';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const BLACK_12 = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 3 12';

describe('вариант на доске анализа', () => {
  it('тот же ход — идём вперёд, другой — отрезаем хвост', () => {
    const v = { moves: ['e4', 'e5', 'Nf3'], cursor: 1 };
    expect(playMove(v, 'e5')).toEqual({ moves: ['e4', 'e5', 'Nf3'], cursor: 2 });
    expect(playMove(v, 'c5')).toEqual({ moves: ['e4', 'c5'], cursor: 2 });
  });

  it('переход держится в пределах варианта', () => {
    const v = { moves: ['e4'], cursor: 0 };
    expect(goTo(v, 5).cursor).toBe(1);
    expect(goTo(v, -1).cursor).toBe(0);
  });

  it('позиция после ходов', () => {
    expect(fenAfter(START, ['e4', 'e5'], 1)).toContain('4P3');
    expect(fenAfter(START, ['e4', 'e4'], 2)).toBe(fenAfter(START, ['e4'], 1));
  });

  it('номера ходов от позиции чёрных', () => {
    expect(moveLabels(BLACK_12, ['Nf6', 'Nc3', 'Bc5'])).toEqual(['12… Nf6', '13. Nc3', 'Bc5']);
    expect(moveLabels(START, ['e4', 'e5'])).toEqual(['1. e4', 'e5']);
  });
});

describe('legalPrefix', () => {
  it('линия движка — до первого невозможного хода, SAN приводится к записи chess.js', () => {
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(legalPrefix(start, ['e4', 'e5', 'Nf3', 'Nf3', 'Nc6'])).toEqual(['e4', 'e5', 'Nf3']);
    expect(legalPrefix(start, ['Ke2'])).toEqual([]);
    expect(legalPrefix(start, ['e2e4'])).toEqual(['e4']);
  });
});
