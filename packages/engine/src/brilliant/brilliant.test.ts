import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { analyzeBrilliant } from './brilliant';
import { sacrificeOf } from './sacrifice';

const GREEK_GIFT = 'r1bq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R2QK2R w KQ - 0 1';
// Мат Легаля: 1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5! — ферзь отдан, после Bxd1 мат.
const LEGAL = ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6'];
const QUIET: MoveEval[] = [
  { cp: 30 },
  { cp: 30 },
  { cp: 30 },
  { cp: 40 },
  { cp: 40 },
  { cp: 50 },
  { cp: 50 },
];

describe('sacrificeOf', () => {
  it('слон за пешку на h7 — жертва', () => {
    expect(sacrificeOf(GREEK_GIFT, 'Bxh7+')).toEqual({ piece: 'b', square: 'h7', net: 2 });
  });

  it('ферзь под боем ради мата — жертва, считается самая дорогая добыча', () => {
    const fen = 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5';
    expect(sacrificeOf(fen, 'Nxe5')).toMatchObject({ piece: 'q', square: 'd1', net: 5 });
  });

  it('размен и взятие пешки за пешку — не жертва', () => {
    const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    expect(sacrificeOf(fen, 'exd5')).toBeNull();
    expect(sacrificeOf(fen, 'Nf3')).toBeNull();
  });

  it('при большом перевесе в материале жертва не нужна', () => {
    expect(sacrificeOf('6k1/5ppp/8/8/8/2Q5/5PPP/3R2K1 w - - 0 1', 'Qc8+')).toBeNull();
  });
});

describe('analyzeBrilliant', () => {
  it('находит сыгранную жертву без потери шансов', () => {
    const game = makeGame({
      moves: [...LEGAL, 'Nxe5'],
      evals: [...QUIET, { mate: 3 }, { mate: 3 }],
    });
    const report = analyzeBrilliant([game], HERO);
    expect(report.analyzedGames).toBe(1);
    expect(report.played).toMatchObject([{ san: 'Nxe5', piece: 'q', moveNumber: 5 }]);
    expect(report.missed).toEqual([]);
  });

  it('находит упущенную жертву вместо ошибки', () => {
    const game = makeGame({
      moves: [...LEGAL, 'h3'],
      evals: [...QUIET, { mate: 3 }, { cp: 0, best: 'f3e5' }],
    });
    const report = analyzeBrilliant([game], HERO);
    expect(report.played).toEqual([]);
    expect(report.missed).toMatchObject([{ san: 'Nxe5', playedSan: 'h3', piece: 'q' }]);
  });

  it('та же жертва, упущенная два хода подряд, — один раз', () => {
    const game = makeGame({
      moves: [...LEGAL, 'h3', 'a6', 'a3'],
      evals: [...QUIET, { mate: 3 }, { cp: 0, best: 'f3e5' }, { mate: 3 }, { cp: 0, best: 'f3e5' }],
    });
    const report = analyzeBrilliant([game], HERO);
    expect(report.missed).toMatchObject([{ san: 'Nxe5', playedSan: 'h3' }]);
  });

  it('жертва с потерей шансов — не блестящий ход', () => {
    const game = makeGame({
      moves: [...LEGAL, 'Nxe5'],
      evals: [...QUIET, { cp: 60 }, { cp: -400 }],
    });
    expect(analyzeBrilliant([game], HERO).played).toEqual([]);
  });
});
