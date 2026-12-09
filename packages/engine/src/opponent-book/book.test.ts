import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { HERO, makeGame, NOW } from '../testing';
import { bookMoves, buildOpponentBook } from './book';
import { moveShare, pickBookMove } from './pick';

const START = new Chess().fen();
const after = (...moves: string[]) => {
  const chess = new Chess();
  moves.forEach((m) => chess.move(m));
  return chess.fen();
};

describe('buildOpponentBook', () => {
  const games = [
    makeGame({ moves: ['e4', 'e5', 'Nf3'], winner: 'white' }),
    makeGame({ moves: ['e4', 'c5', 'Nf3'], winner: 'black' }),
    makeGame({ moves: ['e4', 'e5', 'Bc4'], winner: 'draw' }),
    makeGame({ moves: ['d4'], timeClass: 'rapid' }),
    makeGame({ moves: ['c4'], white: { username: 'other' }, black: { username: 'hero' } }),
  ];
  const book = buildOpponentBook(games, HERO, { color: 'white', timeClass: 'blitz', now: NOW });

  it('берёт только партии соперника этим цветом в этом контроле', () => {
    expect(book.games).toBe(3);
    expect(bookMoves(book, START).map((m) => m.san)).toEqual(['e4']);
  });

  it('считает ходы противников и очки соперника против них', () => {
    const replies = bookMoves(book, after('e4'));
    expect(replies.map((m) => [m.san, m.games])).toEqual([
      ['e5', 2],
      ['c5', 1],
    ]);
    expect(replies.find((m) => m.san === 'e5')?.score).toBe(0.75);
    expect(replies.find((m) => m.san === 'c5')?.score).toBe(0);
    expect(replies[0]?.uci).toBe('e7e5');
  });

  it('сводит перестановки ходов в одну позицию', () => {
    const transposed = buildOpponentBook(
      [makeGame({ moves: ['Nf3', 'Nf6', 'd4'] }), makeGame({ moves: ['d4', 'Nf6', 'Nf3', 'e6'] })],
      HERO,
      { color: 'white', timeClass: 'blitz', now: NOW },
    );
    expect(bookMoves(transposed, after('d4', 'Nf6', 'Nf3')).map((m) => m.san)).toEqual(['e6']);
  });

  it('не идёт глубже maxPly', () => {
    const short = buildOpponentBook(games, HERO, {
      color: 'white',
      timeClass: 'blitz',
      now: NOW,
      maxPly: 1,
    });
    expect(bookMoves(short, after('e4'))).toEqual([]);
  });
});

describe('pickBookMove', () => {
  const moves = [
    { san: 'e5', uci: 'e7e5', games: 9, weight: 9, score: 0.5 },
    { san: 'c5', uci: 'c7c5', games: 1, weight: 1, score: 0.5 },
  ];

  it('обычно — с частотой из партий', () => {
    expect(pickBookMove(moves, 'usual', 0.5)?.san).toBe('e5');
    expect(pickBookMove(moves, 'usual', 0.95)?.san).toBe('c5');
  });

  it('сюрпризы — чаще редкие ходы', () => {
    expect(pickBookMove(moves, 'surprise', 0.5)?.san).toBe('c5');
  });

  it('пустая позиция — хода нет', () => {
    expect(pickBookMove([], 'usual', 0.5)).toBeNull();
  });

  it('доля хода', () => {
    expect(moveShare(moves, moves[0]!)).toBe(0.9);
  });
});
