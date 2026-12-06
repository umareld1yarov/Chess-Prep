import { describe, expect, it } from 'vitest';
import { buildMoveTree } from './move-tree';
import { scoreGames } from './scored-game';
import { HERO, makeGame, NOW } from './testing';

describe('buildMoveTree', () => {
  const games = scoreGames(
    [
      makeGame({ moves: ['e4', 'e5', 'Nf3'], winner: 'white' }),
      makeGame({ moves: ['e4', 'c5', 'Nf3'], winner: 'black' }),
      makeGame({ moves: ['e4', 'c5', 'c3'], winner: 'draw' }),
      makeGame({ moves: ['d4', 'd5'], winner: 'white' }),
    ],
    HERO,
    NOW,
  );

  it('считает статистику по каждому ходу и сортирует по частоте', () => {
    const tree = buildMoveTree(games, 'white', { maxPly: 4, minGames: 1 });
    expect(tree.map((n) => n.san)).toEqual(['e4', 'd4']);
    const e4 = tree[0]!;
    expect(e4.stats).toMatchObject({ games: 3, wins: 1, draws: 1, losses: 1, score: 0.5 });
    expect(e4.byPlayer).toBe(true);
    expect(e4.children.map((n) => n.san)).toEqual(['c5', 'e5']);
    expect(e4.children[0]!.byPlayer).toBe(false);
  });

  it('отбрасывает редкие ходы и ограничивает глубину', () => {
    const tree = buildMoveTree(games, 'white', { maxPly: 2, minGames: 2 });
    expect(tree.map((n) => n.san)).toEqual(['e4']);
    expect(tree[0]!.children.map((n) => n.san)).toEqual(['c5']);
    expect(tree[0]!.children[0]!.children).toEqual([]);
  });

  it('хранит ссылки на свежие партии как доказательства', () => {
    const tree = buildMoveTree(games, 'white', { maxPly: 1, minGames: 1 });
    expect(tree[0]!.stats.examples).toHaveLength(3);
    expect(tree[0]!.stats.examples[0]!.url).toMatch(/^https:\/\/lichess\.org\//);
  });
});
