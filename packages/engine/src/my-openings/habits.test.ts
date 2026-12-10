import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { habitPositions } from '../training/habit-positions';
import { trainingPositions } from '../training/positions';
import { habitCheck, openingHabits } from './habits';

// Итальянская белыми: привычный 4. ♘g5?? (конь под ферзём), движок предлагал d3.
const ITALIAN = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Ng5', 'Qxg5'];
const EVALS: MoveEval[] = [30, 30, 30, 30, 30, 30, -300, -300].map((cp) => ({ cp }));
EVALS[6] = { cp: -300, best: 'd2d3' };
const DAY = 24 * 60 * 60 * 1000;
const NOW = 100 * DAY;

const games = [
  makeGame({ playedAt: 10 * DAY, moves: ITALIAN, evals: EVALS, winner: 'black' }),
  makeGame({ playedAt: 20 * DAY, moves: ITALIAN, evals: EVALS, winner: 'black' }),
];

describe('openingHabits', () => {
  it('привычный слабый ход: позиция до него, лучший ход, последний ход соперника', () => {
    const [h] = openingHabits(games, HERO);
    expect(h).toMatchObject({
      family: 'Italian Game',
      color: 'white',
      ply: 6,
      san: 'Ng5',
      best: 'd3',
      times: 2,
      analyzed: 2,
      lastMove: 'f8c5',
      latest: { playedAt: 20 * DAY },
    });
    expect(h?.moves).toEqual(ITALIAN.slice(0, 6));
  });

  it('задача «исправь привычку» в тренировке: id по позиции, без лучшего хода — пустой', () => {
    const habits = openingHabits(games, HERO);
    const [p] = habitPositions(habits);
    expect(p).toMatchObject({ playedSan: 'Ng5', bestSan: 'd3', bestUci: 'd2d3', phase: 'opening' });
    expect(p?.id.startsWith('habit:white:')).toBe(true);
    const [unknown] = habitPositions(habits.map((h) => ({ ...h, best: null })));
    expect(unknown).toMatchObject({ bestSan: '', bestUci: '', line: [] });
    // Та же позиция уже есть как ошибка партии — второй раз не берётся.
    expect(trainingPositions(games, HERO).filter((x) => x.fen === p?.fen)).toHaveLength(1);
  });
});

describe('habitCheck', () => {
  it('до и за последние 2 недели: была ли позиция и сыграл ли тот же ход', () => {
    const fixed = makeGame({ playedAt: 95 * DAY, moves: [...ITALIAN.slice(0, 6), 'd3'] });
    const again = makeGame({ playedAt: 96 * DAY, moves: ITALIAN });
    const habit = openingHabits(games, HERO)[0]!;
    expect(habitCheck([...games, fixed, again], HERO, habit, NOW)).toEqual({
      before: { reached: 2, repeated: 2 },
      recent: { reached: 2, repeated: 1 },
    });
  });
});
