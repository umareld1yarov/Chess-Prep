import { describe, expect, it } from 'vitest';
import type { Game } from '../game';
import { analyzeRepertoire } from '../repertoire';
import { HERO, makeGame, NOW } from '../testing';
import { analyzeMatchup } from './matchup';

const RIVAL = [{ platform: 'lichess' as const, username: 'rival' }];

/** n партий, где `white` играет против `black`; winner — с точки зрения доски. */
function games(white: string, black: string, moves: string, winner: Game['winner'], n: number) {
  return Array.from({ length: n }, () =>
    makeGame({
      white: { username: white },
      black: { username: black },
      moves: moves.split(' '),
      winner,
    }),
  );
}

// Вы (hero) белыми: в сицилианской выигрываете, в испанской проигрываете.
const myGames = [
  ...games('hero', 'x', 'e4 c5 Nf3 d6 d4', 'white', 8),
  ...games('hero', 'x', 'e4 e5 Nf3 Nc6 Bb5', 'black', 6),
];
// Соперник (rival) чёрными: в сицилианской проигрывает, против 1.d4 выигрывает.
const rivalGames = [
  ...games('y', 'rival', 'e4 c5 Nf3 d6 d4', 'white', 10),
  ...games('y', 'rival', 'd4 Nf6 c4 e6', 'black', 10),
];

function matchup(mine: Game[], theirs: Game[]) {
  return analyzeMatchup(
    analyzeRepertoire(mine, HERO, { now: NOW }),
    analyzeRepertoire(theirs, RIVAL, { now: NOW }),
  );
}

describe('analyzeMatchup', () => {
  const [section] = matchup(myGames, rivalGames);

  it('сводит ваш цвет с противоположным цветом соперника', () => {
    expect(section).toMatchObject({
      timeClass: 'blitz',
      myColor: 'white',
      myGames: 14,
      opponentGames: 20,
      insufficientData: false,
    });
  });

  it('строит самую вероятную линию встречи и место, где кончаются партии', () => {
    const line = section!.line;
    expect(line.moves.map((m) => m.san)).toEqual(['e4', 'c5', 'Nf3', 'd6', 'd4']);
    expect(line.moves.map((m) => m.by)).toEqual(['me', 'opponent', 'me', 'opponent', 'me']);
    expect(line.moves[1]).toMatchObject({ share: 1, me: { games: 8 }, opponent: { games: 10 } });
    expect(line.end).toEqual({ kind: 'no-data', side: 'opponent' });
  });

  it('находит общий дебют и на чьей он стороне', () => {
    expect(section!.meetings).toHaveLength(1);
    expect(section!.meetings[0]).toMatchObject({ name: 'Sicilian Defense', verdict: 'favorable' });
    expect(section!.meetings[0]!.edge).toBeGreaterThan(0);
  });

  it('собирает план: слабость соперника, ваш перевес, к чему готовиться', () => {
    expect(section!.plan.map((p) => p.kind)).toEqual(['steer', 'favorable', 'prepare']);
    const [steer] = section!.plan;
    // Линия 1.e4 и дебют «Сицилианская» — одни и те же партии, в плане остаётся только линия.
    expect(steer).toMatchObject({ kind: 'steer', youPlayIt: true, weakness: { kind: 'line' } });
  });

  it('линия обрывается, если ваш обычный ход соперник не встречал', () => {
    const [s] = matchup(games('hero', 'x', 'c4 e5 Nc3', 'white', 12), rivalGames);
    expect(s!.line).toEqual({ moves: [], end: { kind: 'unknown-move', san: 'c4', by: 'me' } });
  });

  it('нет секции, если соперник не играет нужным цветом', () => {
    expect(matchup(myGames, games('rival', 'y', 'e4 e5', 'white', 10))).toEqual([]);
  });
});
