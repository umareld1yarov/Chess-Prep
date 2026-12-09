import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { analyzeFastErrors, fastSeconds, moveClock } from './fast-errors';

const SHUFFLE = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
const MOVES = Array.from({ length: 40 }, (_, i) => SHUFFLE[i % 4] ?? 'Nf3');
const FAST_ERRORS = new Set([20, 22, 24, 26]);

/** hero белыми, 10+0: ходы 11–14 — за 2 с и все с зевком, дальше — по 20 с и без ошибок. */
function game() {
  const evals: MoveEval[] = MOVES.map((_, ply) => ({ cp: FAST_ERRORS.has(ply) ? -400 : 0 }));
  const clocks: number[] = [];
  const left = { white: 600, black: 600 };
  for (let ply = 0; ply < MOVES.length; ply += 1) {
    const white = ply % 2 === 0;
    const spent = !white ? 10 : ply < 20 ? 5 : FAST_ERRORS.has(ply) ? 2 : 20;
    if (white) left.white -= spent;
    else left.black -= spent;
    clocks.push(white ? left.white : left.black);
  }
  return makeGame({ moves: MOVES, evals, clocks, timeControl: '600+0', timeClass: 'rapid' });
}

describe('быстрые ошибки', () => {
  it('порог — 1% стартового времени, от 2 до 10 секунд', () => {
    expect(fastSeconds({ base: 180, increment: 0 })).toBe(2);
    expect(fastSeconds({ base: 600, increment: 0 })).toBe(6);
    expect(fastSeconds({ base: 3600, increment: 0 })).toBe(10);
  });

  it('на быстрых ходах ошибок заметно больше — вывод есть', () => {
    const [rapid] = analyzeFastErrors([game(), game(), game()], HERO);
    expect(rapid).toMatchObject({
      timeClass: 'rapid',
      threshold: 6,
      fastMoves: 12,
      fastErrors: 12,
      slowMoves: 18,
      slowErrors: 0,
      significant: true,
    });
  });

  it('одной партии мало для вывода; время хода — по часам', () => {
    expect(analyzeFastErrors([game()], HERO)[0]?.significant).toBe(false);
    expect(moveClock(game(), 'white', 20)).toEqual({ spent: 2, left: 550, fast: true });
    expect(moveClock(makeGame(), 'white', 2)).toBeNull();
    // Чёрными — свои полуходы (нечётные): над 21-м думал 10 с.
    expect(moveClock(game(), 'black', 21)).toMatchObject({ spent: 10, fast: false });
    expect(moveClock(game(), 'black', 20)).toBeNull();
  });
});
