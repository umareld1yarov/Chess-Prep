import { describe, expect, it } from 'vitest';
import { START_FEN } from '../drill-line';
import { gamePly, type GamePly } from './game';
import { reviewFromEvals } from './review';

function play(moves: [string, GamePly['by'], GamePly['intent']?][]): GamePly[] {
  const history: GamePly[] = [];
  for (const [san, by, intent] of moves) {
    const ply = gamePly(history.at(-1)?.fen ?? START_FEN, san, by, by === 'me' ? 'me' : 'engine');
    if (!ply) throw new Error(san);
    history.push(intent ? { ...ply, intent } : ply);
  }
  return history;
}

describe('reviewFromEvals', () => {
  it('ваш зевок и наказанная ошибка бота', () => {
    // 1.e4 e5 2.Qh5?? Nc6 3.Bc4 Qe7?? 4.Qxf7... — упрощённо: оценки задаём сами.
    const history = play([
      ['e4', 'me'],
      ['e5', 'opponent'],
      ['Qh5', 'me'],
      ['Nf6', 'opponent', 'blunder'],
      ['Qxe5+', 'me'],
    ]);
    const evals = [{ cp: 30 }, { cp: 30 }, { cp: -200, best: 'g1f3' }, { cp: 600 }, { cp: 580 }];
    const review = reviewFromEvals(history, 'white', { winner: 'me', reason: 'resign' }, evals, 0);
    expect(review.myMistakes.map((m) => m.san)).toEqual(['Qh5']);
    expect(review.punish).toEqual([{ ply: 3, replySan: 'Qxe5+', punished: true }]);
  });
});
