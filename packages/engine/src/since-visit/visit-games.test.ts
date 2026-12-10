import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { openingHabits } from '../my-openings/habits';
import { HERO, makeGame } from '../testing';
import { visitGames } from './visit-games';

// Итальянская белыми: привычный 4. ♘g5?? (конь под ферзём), движок предлагал d3.
const ITALIAN = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Ng5', 'Qxg5'];
const EVALS: MoveEval[] = [30, 30, 30, 30, 30, 30, -300, -300].map((cp) => ({ cp }));
EVALS[6] = { cp: -300, best: 'd2d3' };
const FIXED = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3', 'd6'];
const DAY = 24 * 60 * 60 * 1000;

describe('visitGames', () => {
  const old = [
    makeGame({ playedAt: 10 * DAY, moves: ITALIAN, evals: EVALS, winner: 'black' }),
    makeGame({ playedAt: 20 * DAY, moves: ITALIAN, evals: EVALS, winner: 'black' }),
  ];
  const habits = openingHabits(old, HERO);

  it('свежие партии от новых к старым: итог, зевки, повторил ли привычку', () => {
    const fresh = makeGame({ playedAt: 30 * DAY, moves: FIXED, winner: 'white' });
    const [a, b] = visitGames([...old, fresh], HERO, habits);
    expect(a).toEqual({
      playedAt: 30 * DAY,
      outcome: 'win',
      moves: null,
      blunders: 0,
      habits: [{ label: '4. Ng5', repeated: false }],
    });
    expect(b).toMatchObject({ outcome: 'loss', blunders: 1, habits: [{ repeated: true }] });
    expect(b?.moves).toBeGreaterThan(0);
  });

  it('не больше max партий; без привычек — пустой список', () => {
    expect(visitGames(old, HERO, [], 1)).toHaveLength(1);
    expect(visitGames(old, HERO, [])[0]?.habits).toEqual([]);
  });
});
