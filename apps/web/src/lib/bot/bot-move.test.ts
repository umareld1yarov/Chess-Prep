import { describe, expect, it } from 'vitest';
import { candidatesFrom, motifOfLines } from './bot-move';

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
    expect(result[0]).toEqual({ uci: 'e7e5', loss: 0, pawnLoss: 0 });
    expect(result[1]?.pawnLoss).toBe(1);
    expect(result[1]?.loss).toBeGreaterThan(0.15);
  });

  it('мат в свою пользу — лучший ход', () => {
    const fen = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
    const result = candidatesFrom(fen, [line('a1a8', { mate: 1 }), line('g1f1', { cp: 500 })]);
    expect(result[0]?.loss).toBe(0);
    expect(result[1]?.loss).toBeGreaterThan(0);
  });
});

describe('motifOfLines', () => {
  it('ход, после которого берут незащищённую фигуру, — «фигура без защиты»', () => {
    // Белый конь на e5 под боем пешки d6; Nc4 спасает, h3 оставляет коня.
    const fen = 'rnbqkb1r/ppp2ppp/3p1n2/4N3/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 4';
    const lines = [
      { multipv: 1, depth: 9, cp: 0, uci: ['e5c4', 'd6d5'], san: [] },
      { multipv: 2, depth: 9, cp: -300, uci: ['h2h3', 'd6e5'], san: [] },
    ];
    const motifOf = motifOfLines(fen, lines);
    expect(motifOf({ uci: 'h2h3', loss: 0.5 })).toBe('hanging');
  });
});
