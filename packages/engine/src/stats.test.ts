import { describe, expect, it } from 'vitest';
import { scoreGames } from './scored-game';
import { addGame, emptyStats, MAX_EXAMPLES } from './stats';
import { HERO, makeGame, NOW } from './testing';

const DAY = 24 * 60 * 60 * 1000;

describe('addGame', () => {
  it('считает итоги и очки: ничья — пол-очка', () => {
    const stats = emptyStats();
    addGame(stats, makeGame(), 'win', 1);
    addGame(stats, makeGame(), 'draw', 0.5);
    addGame(stats, makeGame(), 'loss', 0.25);
    expect(stats).toMatchObject({
      games: 3,
      wins: 1,
      draws: 1,
      losses: 1,
      weight: 1.75,
      score: 0.5,
    });
  });

  it('примеры — самые свежие, не больше трёх', () => {
    const stats = emptyStats();
    for (let i = 0; i < 5; i++) {
      addGame(stats, makeGame({ id: `d${i}`, playedAt: NOW + i * DAY }), 'win', 1);
    }
    expect(stats.examples).toHaveLength(MAX_EXAMPLES);
    expect(stats.examples.map((e) => e.id)).toEqual(['d4', 'd3', 'd2']);
    expect(stats.lastPlayedAt).toBe(NOW + 4 * DAY);
  });
});

describe('scoreGames', () => {
  it('берёт только партии игрока, с цветом, итогом и дебютом по ходам', () => {
    const asBlack = makeGame({
      white: { username: 'other', rating: 1500 },
      black: { username: 'Hero', rating: 1500 },
      winner: 'white',
    });
    const stranger = makeGame({
      white: { username: 'a', rating: 1500 },
      black: { username: 'b', rating: 1500 },
    });
    const scored = scoreGames([makeGame(), asBlack, stranger], HERO, NOW);
    expect(scored.map((s) => [s.color, s.outcome])).toEqual([
      ['white', 'win'],
      ['black', 'loss'],
    ]);
    expect(scored[0]?.opening?.family).toBe('Ruy Lopez');
    expect(scored[0]?.weight).toBeGreaterThan(0);
  });
});
