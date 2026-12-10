import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { myOpeningDetail } from './detail';
import { myRepertoire } from './repertoire';
import { typicalLine } from './typical-line';

// Итальянская: 4. ♘g5?? отдаёт коня ферзю.
const ITALIAN = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Ng5', 'Qxg5'];
const EVALS: MoveEval[] = [30, 30, 30, 30, 30, 30, -300, -300].map((cp) => ({ cp }));
EVALS[6] = { cp: -300, best: 'd2d3' };
const LONDON = ['d4', 'd5', 'Bf4', 'Nf6', 'e3'];
const black = { white: { username: 'villain' }, black: { username: 'hero' } };

const games = [
  makeGame({ playedAt: 3, moves: ITALIAN, evals: EVALS, winner: 'black' }),
  makeGame({ playedAt: 2, moves: ITALIAN, evals: EVALS, winner: 'black' }),
  makeGame({ playedAt: 1, moves: ITALIAN, winner: 'white' }),
  makeGame({ playedAt: 4, moves: LONDON, winner: 'draw' }),
  makeGame({ playedAt: 5, moves: LONDON, ...black, winner: 'black' }),
];

describe('myRepertoire', () => {
  it('белыми и чёрными против первого хода соперника, частые дебюты первыми', () => {
    const slots = myRepertoire(games, HERO);
    expect(slots.map((s) => [s.slot, s.games, s.points])).toEqual([
      ['white', 4, 1.5],
      ['d4', 1, 1],
    ]);
    expect(slots[0]!.openings[0]).toMatchObject({
      family: 'Italian Game',
      games: 3,
      points: 1,
      analyzed: 2,
      errors: 2,
      lastPlayed: 3,
    });
    expect(slots[0]!.firstMoves.map((f) => [f.move, f.games])).toEqual([
      ['e4', 3],
      ['d4', 1],
    ]);
    expect(slots[1]!.firstMoves).toEqual([]);
  });
});

describe('myOpeningDetail', () => {
  const d = myOpeningDetail(games, HERO, 'Italian Game', 'white');

  it('результат в дебюте и обычный этим цветом', () => {
    expect(d).toMatchObject({ games: 3, points: 1, baseline: { games: 4, points: 1.5 } });
    expect(d.analyzed).toBe(2);
    expect(d.recent.map((g) => g.outcome)).toEqual(['loss', 'loss', 'win']);
  });

  it('слабый привычный ход в обычной линии: сколько раз, из скольких разобранных, что лучше', () => {
    const ng5 = d.line[6];
    expect(ng5).toMatchObject({
      san: 'Ng5',
      mine: true,
      weak: { times: 2, analyzed: 2, best: 'd3', worst: 'blunder' },
    });
    expect(d.line[4]?.weak).toBeUndefined();
  });

  it('повтор ошибки в той же позиции: сколько раз, какими ходами, сколько раз до неё доходили', () => {
    expect(d.mistakes).toHaveLength(2);
    expect(d.repeated).toHaveLength(1);
    expect(d.repeated[0]).toMatchObject({
      times: 2,
      reached: 3,
      latest: { san: 'Ng5', playedAt: 3 },
      moves: ['Ng5'],
    });
  });
});

describe('typicalLine', () => {
  it('самый частый ход, пока линию держат 2 партии; чей ход — по цвету', () => {
    const line = typicalLine([ITALIAN, ITALIAN.slice(0, 5), ['e4', 'c5']], 'white');
    expect(line.map((p) => [p.san, p.games, p.mine])).toEqual([
      ['e4', 3, true],
      ['e5', 2, false],
      ['Nf3', 2, true],
      ['Nc6', 2, false],
      ['Bc4', 2, true],
    ]);
  });
});

describe('ход, задающий дебют', () => {
  it('2…d6 в защите Филидора — выбор дебюта, а не привычка', () => {
    const philidor = ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Nd7'];
    const evals: MoveEval[] = [30, 30, 30, 120, 120, 120].map((cp) => ({ cp }));
    const list = [1, 2, 3].map((playedAt) =>
      makeGame({ playedAt, moves: philidor, evals, ...black, winner: 'white' }),
    );
    const d = myOpeningDetail(list, HERO, 'Philidor Defense', 'black');
    expect(d.line[3]?.san).toBe('d6');
    expect(d.line[3]?.weak).toBeUndefined();
  });
});
