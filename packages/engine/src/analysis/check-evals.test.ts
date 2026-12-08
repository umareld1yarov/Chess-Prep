import { describe, expect, it } from 'vitest';
import type { Game } from '../game';
import { checkEvals } from './check-evals';

const game: Game = {
  id: 'x',
  platform: 'chesscom',
  url: 'https://www.chess.com/game/live/x',
  playedAt: 0,
  timeClass: 'blitz',
  timeControl: '180',
  rated: true,
  white: { username: 'villain' },
  black: { username: 'hero' },
  winner: 'white',
  moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
};

const quiet = [{ cp: 30 }, { cp: 25 }, { cp: 20 }, { cp: 25 }, { cp: 20 }];

describe('checkEvals', () => {
  it('пропускает честные оценки и выбрасывает лишние поля', () => {
    const blunder = { mate: 1, best: 'd8e7', line: ['Qe7', 'Qxe5', 'Nxe5'], extra: 1 };
    expect(checkEvals(game, [...quiet, blunder])).toEqual([
      ...quiet,
      { mate: 1, best: 'd8e7', line: ['Qe7', 'Qxe5', 'Nxe5'] },
    ]);
  });

  it('отказывает, если оценок больше, чем ходов', () => {
    const evals = Array.from({ length: 8 }, () => ({ cp: 0 }));
    expect(checkEvals(game, evals)).toBeNull();
  });

  it('отказывает невозможному лучшему ходу и чужой линии', () => {
    expect(checkEvals(game, [{ cp: 30, best: 'e2e5' }])).toBeNull();
    expect(checkEvals(game, [...quiet, { mate: 1, best: 'd8e7', line: ['Qf6'] }])).toBeNull();
    expect(
      checkEvals(game, [...quiet, { mate: 1, best: 'd8e7', line: ['Qe7', 'Ke3'] }]),
    ).toBeNull();
  });

  it('требует ровно одну оценку: сантипешки или мат', () => {
    expect(checkEvals(game, [{}])).toBeNull();
    expect(checkEvals(game, [{ cp: 10, mate: 3 }])).toBeNull();
  });
});
