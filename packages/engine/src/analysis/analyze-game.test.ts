import { describe, expect, it } from 'vitest';
import type { Game } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import {
  analyzeGame,
  DEEP_DEPTH,
  positionKey,
  SHALLOW_DEPTH,
  type EngineEval,
  type Evaluate,
} from './analyze-game';

// 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7#
const game: Game = {
  id: 'x',
  platform: 'lichess',
  url: 'https://lichess.org/x',
  playedAt: 0,
  timeClass: 'blitz',
  timeControl: '180+0',
  rated: true,
  white: { username: 'villain' },
  black: { username: 'hero' },
  winner: 'white',
  moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
};
const BEFORE_BLUNDER = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq -';

/** Фальшивый движок: после Nf6 — мат в 1, в позиции перед ним лучший ход Qe7. */
function fakeEngine() {
  const calls: { depth: number; count: number }[] = [];
  const evaluate: Evaluate = (fens, depth) => {
    calls.push({ depth, count: fens.length });
    const map = new Map<string, EngineEval>();
    for (const fen of fens) {
      const key = positionKey(fen);
      if (key.startsWith('r1bqkb1r/pppp1ppp/2n2n2')) map.set(key, { mate: 1, best: 'h5f7' });
      else if (key === BEFORE_BLUNDER)
        map.set(key, { cp: 20, best: 'd8e7', pv: ['d8e7', 'h5e5', 'c6e5'] });
      else map.set(key, { cp: 25, best: 'a2a3' });
    }
    return Promise.resolve(map);
  };
  return { evaluate, calls };
}

describe('analyzeGame', () => {
  it('глубоко перепроверяет только критический момент и даёт лучший ход', async () => {
    const { evaluate, calls } = fakeEngine();
    const evals = await analyzeGame(game, evaluate);

    // После мата позиции нет: оценок на одну меньше, чем ходов.
    expect(evals).toHaveLength(6);
    expect(evals[5]).toEqual({ mate: 1, best: 'd8e7', line: ['Qe7', 'Qxe5', 'Nxe5'] });
    expect(evals.slice(0, 5).every((e) => e.best === undefined)).toBe(true);
    expect(calls).toEqual([
      { depth: SHALLOW_DEPTH, count: 7 },
      { depth: DEEP_DEPTH, count: 2 },
    ]);

    const found = findMistakes({ ...game, evals }, 'black');
    expect(found?.mistakes[0]).toMatchObject({ san: 'Nf6', kind: 'blunder', bestSan: 'Qe7' });
  });

  it('ключ позиции без счётчиков ходов', () => {
    expect(positionKey('8/8/8/8/8/8/8/K6k w - - 12 80')).toBe('8/8/8/8/8/8/8/K6k w - -');
  });
});
