import { describe, expect, it } from 'vitest';
import { buildOpponentBook, type Game } from '@chess-prep/engine';
import { drillEnd, drillMove, isMyTurn, lineRecord, START_FEN, type DrillPly } from './drill-line';

const OPP = [{ platform: 'lichess' as const, username: 'villain' }];
const game = (moves: string[], winner: Game['winner']): Game => ({
  id: moves.join(''),
  platform: 'lichess',
  url: '',
  playedAt: 0,
  timeClass: 'rapid',
  timeControl: '600+0',
  rated: true,
  white: { username: 'villain' },
  black: { username: 'x' },
  winner,
  moves,
});
// Соперник белыми: всегда 1.e4, против 1...e5 — 2.Nf3.
const book = buildOpponentBook(
  [
    game(['e4', 'e5', 'Nf3'], 'white'),
    game(['e4', 'e5', 'Nf3'], 'black'),
    game(['e4', 'c5'], 'white'),
  ],
  OPP,
  { color: 'white', timeClass: 'rapid', now: 0 },
);

function play(...moves: [string, DrillPly['by']][]): DrillPly[] {
  const history: DrillPly[] = [];
  for (const [san, by] of moves) {
    const ply = drillMove(book, history.at(-1)?.fen ?? START_FEN, san, by);
    if (!ply) throw new Error(san);
    history.push(ply);
  }
  return history;
}

describe('прогон дебюта', () => {
  it('отмечает ходы из книги и их долю', () => {
    const [e4, e5] = play(['e4', 'opponent'], ['e5', 'me']);
    expect(e4?.share).toBe(1);
    expect(e5?.book?.games).toBe(2);
    expect(e5?.share).toBeCloseTo(2 / 3);
  });

  it('продолжает, пока сопернику есть чем ответить', () => {
    expect(drillEnd(book, [], 'black')).toBeNull();
    expect(isMyTurn(play(['e4', 'opponent']), 'black')).toBe(true);
    expect(drillEnd(book, play(['e4', 'opponent'], ['e5', 'me']), 'black')).toBeNull();
  });

  it('ваш новый ход и конец его партий различаются', () => {
    expect(drillEnd(book, play(['e4', 'opponent'], ['e6', 'me']), 'black')).toEqual({
      kind: 'new-move',
    });
    expect(drillEnd(book, play(['e4', 'opponent'], ['c5', 'me']), 'black')).toEqual({
      kind: 'no-games',
    });
  });

  it('итог линии — самый глубокий известный ход', () => {
    const history = play(['e4', 'opponent'], ['e5', 'me'], ['Nf3', 'opponent'], ['Nc6', 'me']);
    expect(lineRecord(history)?.san).toBe('Nf3');
    expect(lineRecord(history)?.score).toBe(0.5);
  });

  it('невозможный ход — null', () => {
    expect(drillMove(book, START_FEN, 'e5', 'me')).toBeNull();
  });
});
