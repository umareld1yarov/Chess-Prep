import { describe, expect, it } from 'vitest';
import type { MotifType } from '../mistakes/motif';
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
    motifs: [],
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

describe('ошибки его видов', () => {
  const style = { ...ratingStyle(1500), motifs: { fork: 0.8, hanging: 0.2 } };
  const pool = [
    { uci: 'a2a3', loss: 0 },
    { uci: 'h2h4', loss: 0.31 },
    { uci: 'g1h3', loss: 0.45 },
  ];
  const motifOf = (c: { uci: string }): MotifType => (c.uci === 'g1h3' ? 'fork' : 'other');

  it('чаще выбирает его вид ошибки, даже если она дороже', () => {
    const picks = Array.from({ length: 20 }, (_, i) =>
      chooseBotMove(pool, style, 'middlegame', seq(0, (i + 0.5) / 20), motifOf),
    );
    const forks = picks.filter((p) => p?.move.uci === 'g1h3').length;
    expect(forks).toBeGreaterThan(14);
    expect(picks[0]?.intent).toBe('blunder');
    expect(picks.find((p) => p?.move.uci === 'g1h3')?.motif).toBe('fork');
  });

  it('без его видов — самая дешёвая, вид всё равно назван', () => {
    const plain = ratingStyle(1500);
    expect(chooseBotMove(pool, plain, 'middlegame', seq(0), motifOf)).toEqual({
      move: pool[1],
      intent: 'blunder',
      motif: 'other',
    });
  });
});

describe('opponentStyle: виды ошибок', () => {
  const base = {
    insufficientData: false,
    perGame: { inaccuracy: 1, mistake: 1, blunder: 1 },
    phases: [],
  };
  it('доли — среди названных, мало ошибок — без видов', () => {
    const many = {
      ...base,
      motifs: [
        { type: 'hanging', count: 6 },
        { type: 'fork', count: 2 },
      ],
    } as unknown as MistakeSection;
    expect(opponentStyle(1500, many).motifs).toEqual({ hanging: 0.75, fork: 0.25 });
    const few = { ...base, motifs: [{ type: 'fork', count: 2 }] } as unknown as MistakeSection;
    expect(opponentStyle(1500, few).motifs).toBeUndefined();
  });
});

describe('большой перевес', () => {
  it('шансы не меняются, но фигуры бот не раздаёт', () => {
    const saturated = [
      { uci: 'a1a2', loss: 0, pawnLoss: 0 },
      { uci: 'b1b2', loss: 0.001, pawnLoss: 3 },
      { uci: 'c1c2', loss: 0.002, pawnLoss: 9 },
    ];
    const style = ratingStyle(700);
    const picks = Array.from(
      { length: 20 },
      (_, i) => chooseBotMove(saturated, style, 'middlegame', seq(0.99, (i + 0.5) / 20))?.move.uci,
    );
    expect(picks.filter((p) => p === 'a1a2').length).toBeGreaterThan(17);
    expect(picks).not.toContain('c1c2');
  });
});
