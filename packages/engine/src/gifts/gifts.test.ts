import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { gameGifts, giftStats } from './gifts';

// hero белыми: 1... e5?? — подарок, 2. Nf3? — упущен; 3... a6?? — подарок, 4. Ba4 — наказан.
const MOVES = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4'];
const EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 300 },
  { cp: 20, best: 'f1c4' },
  { cp: 20 },
  { cp: -300, best: 'b5a4' },
  { cp: 300 },
  { cp: 300 },
];

describe('подарки соперника', () => {
  it('сколько его ошибок наказали следующим ходом', () => {
    const game = makeGame({ moves: MOVES, evals: EVALS });
    expect(gameGifts(game, 'white')).toEqual({ total: 2, punished: 1 });
    // Чёрными: 2. Nf3? удержали ответом 2... Nc6, 3. Bb5?? вернули ответом 3... a6??.
    expect(gameGifts(game, 'black')).toEqual({ total: 2, punished: 1 });
    expect(gameGifts(makeGame(), 'white')).toBeNull();
  });

  it('сумма по разобранным партиям с даты', () => {
    const games = [
      makeGame({ playedAt: 10, moves: MOVES, evals: EVALS }),
      makeGame({ playedAt: 20, moves: MOVES, evals: EVALS }),
      makeGame({ playedAt: 30 }),
    ];
    expect(giftStats(games, HERO)).toEqual({ total: 4, punished: 2, games: 2 });
    expect(giftStats(games, HERO, 15)).toEqual({ total: 2, punished: 1, games: 1 });
  });
});
