import { describe, expect, it } from 'vitest';
import { makeGame, HERO } from '../testing';
import { weeklyProgress } from './weekly';

const NOW = Date.UTC(2026, 11, 7);
const DAY = 24 * 60 * 60 * 1000;

// Герой чёрными зевает мат: 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7#.
const blundered = (daysAgo: number) =>
  makeGame({
    playedAt: NOW - daysAgo * DAY,
    moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
    evals: [{ cp: 30 }, { cp: 30 }, { cp: 20 }, { cp: 30 }, { cp: 20 }, { mate: 1, best: 'd8e7' }],
    white: { username: 'villain' },
    black: { username: 'hero' },
    winner: 'white',
  });
const clean = (daysAgo: number) =>
  makeGame({
    playedAt: NOW - daysAgo * DAY,
    evals: [{ cp: 20 }, { cp: 25 }, { cp: 20 }, { cp: 25 }, { cp: 20 }],
  });

describe('weeklyProgress', () => {
  it('раскладывает партии по неделям, последняя — последние 7 дней', () => {
    const games = [
      ...[1, 2, 3].map((d) => clean(d)),
      ...[8, 9, 10, 11].map((d) => blundered(d)),
      clean(20),
    ];
    const weeks = weeklyProgress(games, HERO, 'blitz', NOW, 4);
    expect(weeks).toHaveLength(4);
    expect(weeks[3]).toMatchObject({ games: 3, analyzedGames: 3, blunders: 0, errors: 0 });
    // 1 зевок на 3 своих хода — 33,3 на 100 ходов.
    expect(weeks[2]?.games).toBe(4);
    expect(weeks[2]?.blunders).toBeCloseTo(100 / 3);
    // Одна партия за неделю — точки нет.
    expect(weeks[1]).toMatchObject({ games: 1, blunders: null });
    expect(weeks[0]).toMatchObject({ games: 0, blunders: null, timeTrouble: null });
  });

  it('другие контроли и чужие партии не считает', () => {
    const games = [
      ...[1, 2, 3].map((d) => makeGame({ ...clean(d), timeClass: 'rapid' })),
      makeGame({ playedAt: NOW - DAY, white: { username: 'x' }, black: { username: 'y' } }),
    ];
    const weeks = weeklyProgress(games, HERO, 'blitz', NOW, 2);
    expect(weeks.map((w) => w.games)).toEqual([0, 0]);
  });
});
