import { describe, expect, it } from 'vitest';
import { candidatesFrom } from './bot-move';

const line = (uci: string, e: { cp?: number; mate?: number }) => ({
  multipv: 1,
  depth: 9,
  ...e,
  uci: [uci],
  san: [],
});

describe('candidatesFrom', () => {
  it('потеря — для стороны, которая ходит (чёрные: оценка для белых переворачивается)', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const result = candidatesFrom(fen, [line('e7e5', { cp: 20 }), line('f7f6', { cp: 120 })]);
    expect(result[0]).toEqual({ uci: 'e7e5', loss: 0 });
    expect(result[1]?.loss).toBeGreaterThan(0.15);
  });

  it('мат в свою пользу — лучший ход', () => {
    const fen = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
    const result = candidatesFrom(fen, [line('a1a8', { mate: 1 }), line('g1f1', { cp: 500 })]);
    expect(result[0]?.loss).toBe(0);
    expect(result[1]?.loss).toBeGreaterThan(0);
  });
});
