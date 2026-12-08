import { describe, expect, it } from 'vitest';
import { applyMove, legalTargets, resolveMove } from './board-input';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
// Белая пешка на e7, превращение на e8 или со взятием на d8.
const PROMO = '3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1';

describe('resolveMove', () => {
  it('обычный ход и невозможный ход', () => {
    expect(resolveMove(START, 'e2', 'e4')).toEqual({
      kind: 'move',
      move: { from: 'e2', to: 'e4' },
    });
    expect(resolveMove(START, 'e2', 'e5')).toEqual({ kind: 'illegal' });
    expect(resolveMove(START, 'e7', 'e5')).toEqual({ kind: 'illegal' });
  });

  it('превращение спрашивает фигуру', () => {
    expect(resolveMove(PROMO, 'e7', 'e8')).toEqual({
      kind: 'promotion',
      from: 'e7',
      to: 'e8',
      color: 'white',
    });
    expect(resolveMove(PROMO, 'e7', 'd8').kind).toBe('promotion');
  });
});

describe('legalTargets', () => {
  it('ходы своей фигуры; чужая и пустая клетка — пусто', () => {
    expect(legalTargets(START, 'g1').sort()).toEqual(['f3', 'h3']);
    expect(legalTargets(START, 'g8')).toEqual([]);
    expect(legalTargets(START, 'e4')).toEqual([]);
  });

  it('превращение — одна клетка, а не четыре хода', () => {
    expect(legalTargets(PROMO, 'e7').sort()).toEqual(['d8', 'e8']);
  });
});

describe('applyMove', () => {
  it('превращение в коня', () => {
    expect(applyMove(PROMO, { from: 'e7', to: 'e8', promotion: 'n' })).toMatchObject({
      san: 'e8=N',
      lan: 'e7e8n',
    });
  });

  it('невозможный ход — null', () => {
    expect(applyMove(START, { from: 'e2', to: 'e5' })).toBeNull();
  });
});
