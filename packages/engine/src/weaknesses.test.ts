import { describe, expect, it } from 'vitest';
import type { Game } from './game';
import { buildMoveTree } from './move-tree';
import { groupOpenings } from './openings';
import { scoreGames } from './scored-game';
import { HERO, makeGame, NOW } from './testing';
import { adjustedScore, findWeaknesses } from './weaknesses';

/** Hero играет чёрными: `moves` — партия, `winner` — с точки зрения доски. */
function black(moves: string, winner: Game['winner'], n: number): Game[] {
  return Array.from({ length: n }, () =>
    makeGame({
      white: { username: 'villain' },
      black: { username: 'hero' },
      moves: moves.split(' '),
      winner,
    }),
  );
}

function analyze(games: Game[]) {
  const scored = scoreGames(games, HERO, NOW);
  const tree = buildMoveTree(scored, 'black', { maxPly: 6, minGames: 2 });
  const openings = groupOpenings(scored);
  const points = scored.reduce(
    (s, g) => s + (g.outcome === 'win' ? 1 : g.outcome === 'draw' ? 0.5 : 0),
    0,
  );
  return findWeaknesses(tree, openings, points / scored.length);
}

describe('findWeaknesses', () => {
  it('находит ход, после которого соперник проигрывает', () => {
    const weaknesses = analyze([
      ...black('e4 c5 Nf3 d6', 'black', 12), // против 1.e4 он уверенно выигрывает
      ...black('d4 Nf6 c4 e6', 'white', 8), //  против 1.d4 — проигрывает
    ]);
    const line = weaknesses.find((w) => w.kind === 'line');
    expect(line?.moves).toEqual(['d4']);
    expect(line?.stats).toMatchObject({ games: 8, losses: 8 });
    expect(line!.adjustedScore).toBeLessThan(line!.baseline);
  });

  it('оставляет одну линию на ветку', () => {
    const weaknesses = analyze([
      ...black('e4 c5 Nf3 d6', 'black', 12),
      ...black('d4 Nf6 c4 e6', 'white', 8),
    ]);
    const lines = weaknesses.filter((w) => w.kind === 'line');
    expect(lines).toHaveLength(1);
  });

  it('называет дебют слабой линии и сам дебют', () => {
    const weaknesses = analyze([
      ...black('e4 c5 Nf3 d6', 'black', 12),
      ...black('d4 Nf6 c4 e6', 'white', 8),
    ]);
    expect(weaknesses.find((w) => w.kind === 'opening')?.name).toBe('Indian Defense');
  });

  it('не считает слабостью маленькую выборку', () => {
    const weaknesses = analyze([
      ...black('e4 c5 Nf3 d6', 'black', 12),
      ...black('d4 Nf6 c4 e6', 'white', 3),
    ]);
    expect(weaknesses).toEqual([]);
  });

  it('ничего не находит, если результат ровный', () => {
    expect(analyze([...black('e4 c5', 'draw', 10), ...black('d4 d5', 'draw', 10)])).toEqual([]);
  });
});

describe('adjustedScore', () => {
  it('подтягивает маленькую выборку к среднему', () => {
    const stats = {
      games: 5,
      wins: 0,
      draws: 0,
      losses: 5,
      weight: 5,
      score: 0,
      lastPlayedAt: 0,
      examples: [],
    };
    expect(adjustedScore(stats, 0.6)).toBeCloseTo(0.3);
  });
});
