import { describe, expect, it } from 'vitest';
import { gamePly, gameResult, type GamePly } from './game';
import { START_FEN } from '../drill-line';

function play(moves: string[], myColor: 'white' | 'black'): GamePly[] {
  const history: GamePly[] = [];
  for (const san of moves) {
    const fen = history.at(-1)?.fen ?? START_FEN;
    const white = fen.split(' ')[1] === 'w';
    const by = white === (myColor === 'white') ? 'me' : 'opponent';
    const ply = gamePly(fen, san, by, by === 'me' ? 'me' : 'engine');
    if (!ply) throw new Error(san);
    history.push(ply);
  }
  return history;
}

describe('gameResult', () => {
  it('мат — кто победил с вашей стороны', () => {
    const mate = ['f3', 'e5', 'g4', 'Qh4#'];
    expect(gameResult(play(mate, 'white'), 'white')).toEqual({
      winner: 'opponent',
      reason: 'mate',
    });
    expect(gameResult(play(mate, 'black'), 'black')).toEqual({ winner: 'me', reason: 'mate' });
  });

  it('троекратное повторение — ничья', () => {
    const moves = ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8'];
    expect(gameResult(play(moves, 'white'), 'white')).toEqual({
      winner: 'draw',
      reason: 'repetition',
    });
  });

  it('партия идёт', () => {
    expect(gameResult(play(['e4'], 'white'), 'white')).toBeNull();
    expect(gamePly(START_FEN, 'e5', 'me', 'me')).toBeNull();
  });
});
