import { describe, expect, it } from 'vitest';
import { buildOpponentBook, type Game } from '@chess-prep/engine';
import { START_FEN } from '../drill-line';
import { gamePly, type GamePly } from './game';
import { reviewOpening } from './opening-review';

const OPP = [{ platform: 'lichess' as const, username: 'villain' }];
let n = 0;
const game = (moves: string[], winner: Game['winner']): Game => ({
  id: `g${++n}`,
  platform: 'lichess',
  url: '',
  playedAt: 0,
  timeClass: 'rapid',
  timeControl: '600+0',
  rated: true,
  white: { username: 'x' },
  black: { username: 'villain' },
  winner,
  moves,
});
// Соперник чёрными: против 1.e4 играет e5. Против 2.Nf3 он набирает много, против 2.Bc4 — мало.
const book = buildOpponentBook(
  [
    ...Array.from({ length: 4 }, () => game(['e4', 'e5', 'Nf3', 'Nc6'], 'black')),
    ...Array.from({ length: 3 }, () => game(['e4', 'e5', 'Bc4', 'Nf6'], 'white')),
  ],
  OPP,
  { color: 'black', timeClass: 'rapid', now: 0 },
);

function play(...moves: [string, GamePly['by']][]): GamePly[] {
  const history: GamePly[] = [];
  for (const [san, by] of moves) {
    const ply = gamePly(history.at(-1)?.fen ?? START_FEN, san, by, by === 'me' ? 'me' : 'book');
    if (!ply) throw new Error(san);
    history.push(ply);
  }
  return history;
}

describe('reviewOpening', () => {
  it('вы ушли из его партий — и что было выгоднее', () => {
    const review = reviewOpening(book, play(['e4', 'me'], ['e5', 'opponent'], ['d4', 'me']));
    expect(review).toMatchObject({ kind: 'you-left', ply: 2, san: 'd4' });
    expect(review.kind === 'you-left' && review.better?.san).toBe('Bc4');
    expect(review.kind === 'you-left' && review.usual?.san).toBe('Nf3');
  });

  it('его партии кончились', () => {
    const history = play(['e4', 'me'], ['e5', 'opponent'], ['Nf3', 'me'], ['d6', 'opponent']);
    expect(reviewOpening(book, history)).toEqual({ kind: 'he-left', ply: 3 });
  });

  it('всё по его партиям', () => {
    const history = play(['e4', 'me'], ['e5', 'opponent'], ['Nf3', 'me'], ['Nc6', 'opponent']);
    expect(reviewOpening(book, history)).toEqual({ kind: 'whole' });
  });
});
