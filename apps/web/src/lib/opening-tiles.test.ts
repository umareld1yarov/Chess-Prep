import { describe, expect, it } from 'vitest';
import type { MyOpening, RepertoireSlot } from '@chess-prep/engine';
import { openingTiles } from './opening-tiles';

const o = (family: string, games: number, points: number): MyOpening => ({
  family,
  games,
  points,
  analyzed: 0,
  errors: 0,
  lastPlayed: 0,
});

const slot = (s: RepertoireSlot['slot'], openings: MyOpening[]): RepertoireSlot => ({
  slot: s,
  color: s === 'white' ? 'white' : 'black',
  games: openings.reduce((n, x) => n + x.games, 0),
  points: openings.reduce((n, x) => n + x.points, 0),
  openings,
  firstMoves: [],
});

describe('openingTiles', () => {
  it('сначала где больше всего очков ушло, затем один лучший дебют', () => {
    const tiles = openingTiles([
      slot('white', [
        o('Sicilian Defense', 6, 2),
        o('Italian Game', 20, 12),
        o('French Defense', 10, 8),
        o('Caro-Kann Defense', 8, 3),
      ]),
    ]);
    expect(tiles.map((t) => [t.opening.family, t.tone])).toEqual([
      ['Caro-Kann Defense', 'loss'],
      ['Sicilian Defense', 'loss'],
      ['French Defense', 'win'],
    ]);
    expect(tiles[0]?.baseline).toBeCloseTo(25 / 44);
  });

  it('меньше 5 партий и «редкие ответы» не берёт', () => {
    const tiles = openingTiles([
      slot('white', [
        o('Italian Game', 20, 12),
        o('Sicilian Defense', 4, 0),
        o("King's Pawn Game", 6, 0),
      ]),
    ]);
    expect(tiles.map((t) => t.opening.family)).toEqual(['Italian Game']);
  });

  it('обычный результат — по цвету, а не по одному слоту', () => {
    const tiles = openingTiles([
      slot('e4', [o('Italian Game', 9, 4)]),
      slot('d4', [o("Queen's Gambit Declined", 9, 6)]),
    ]);
    expect(tiles.map((t) => t.tone)).toEqual(['loss', 'win']);
  });
});
