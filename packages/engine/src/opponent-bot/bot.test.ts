import { describe, expect, it } from 'vitest';
import type { MistakeSection } from '../mistakes/report';
import { chooseBotMove } from './choose';
import { harderStyle, opponentStyle, ratingStyle } from './style';

const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
};

const CANDIDATES = [
  { uci: 'e2e4', loss: 0 },
  { uci: 'd2d4', loss: 0.02 },
  { uci: 'g2g4', loss: 0.22 },
  { uci: 'f2f3', loss: 0.35 },
  { uci: 'd1h5', loss: 0.9 },
];

describe('ratingStyle', () => {
  it('ниже рейтинг — больше ошибок и разброс', () => {
    const weak = ratingStyle(1000);
    const strong = ratingStyle(2000);
    expect(weak.errors.middlegame.blunder).toBeGreaterThan(strong.errors.middlegame.blunder);
    expect(weak.spread).toBeGreaterThan(strong.spread);
    expect(ratingStyle(1400).spread).toBeCloseTo((0.07 + 0.045) / 2);
    expect(ratingStyle(500).spread).toBe(0.1);
    expect(harderStyle(1400).rating).toBe(1600);
  });
});

describe('opponentStyle', () => {
  const section = {
    insufficientData: false,
    perGame: { inaccuracy: 3, mistake: 1, blunder: 1 },
    phases: [
      { phase: 'opening', moves: 300, errors: 3, rate: 0.01 },
      { phase: 'middlegame', moves: 400, errors: 24, rate: 0.06 },
      { phase: 'endgame', moves: 20, errors: 4, rate: 0.2 },
    ],
  } as unknown as MistakeSection;

  it('берёт его частоту ошибок по фазам, где ходов достаточно', () => {
    const style = opponentStyle(1500, section);
    expect(style.fromGames).toBe(true);
    expect(style.errors.middlegame).toEqual({ mistake: 0.03, blunder: 0.03 });
    expect(style.errors.opening.blunder).toBeCloseTo(0.005);
    expect(style.errors.endgame).toEqual(ratingStyle(1500).errors.endgame);
  });

  it('без данных — по рейтингу', () => {
    expect(opponentStyle(1500).fromGames).toBe(false);
  });
});

describe('chooseBotMove', () => {
  const style = ratingStyle(1500);
  const { mistake, blunder } = style.errors.middlegame;

  it('зевок — самый дешёвый из зевков', () => {
    expect(chooseBotMove(CANDIDATES, style, 'middlegame', seq(0))).toEqual({
      move: CANDIDATES[3],
      intent: 'blunder',
    });
  });

  it('ошибка — из диапазона ошибок', () => {
    const roll = blunder + mistake / 2;
    expect(chooseBotMove(CANDIDATES, style, 'middlegame', seq(roll))?.move.uci).toBe('g2g4');
  });

  it('обычно — один из нормальных ходов', () => {
    const picks = new Set(
      [0.01, 0.5, 0.99].map(
        (r) => chooseBotMove(CANDIDATES, style, 'middlegame', seq(0.9, r))?.move.uci,
      ),
    );
    expect([...picks].every((uci) => uci === 'e2e4' || uci === 'd2d4')).toBe(true);
    expect(picks.size).toBe(2);
  });

  it('нужного зевка нет — играет нормально', () => {
    const safe = CANDIDATES.slice(0, 2);
    expect(chooseBotMove(safe, style, 'middlegame', seq(0, 0.1))?.intent).toBe('normal');
    expect(chooseBotMove([], style, 'middlegame', seq(0))).toBeNull();
  });
});
