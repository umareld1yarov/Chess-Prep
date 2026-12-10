import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { makeGame } from '../testing';
import { gameMoveLists } from './move-lists';

// hero белыми: 1. e4 e5?? 2. Nf3? (упустил подарок) Nc6 3. Bb5?? a6?? 4. Ba4 (наказал).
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

describe('gameMoveLists', () => {
  it('все свои ошибки и все подарки соперника — наказанные и упущенные', () => {
    const lists = gameMoveLists(makeGame({ moves: MOVES, evals: EVALS }), 'white');
    expect(lists?.mine.map((m) => [m.kind, m.mistake.san])).toEqual([
      ['missed-punish', 'Nf3'],
      ['my-error', 'Bb5'],
    ]);
    expect(lists?.gifts.map((m) => [m.kind, m.mistake.san, m.opponentError?.san])).toEqual([
      ['missed-punish', 'Nf3', 'e5'],
      ['punished', 'a6', undefined],
    ]);
    expect(lists?.gifts[1]).toMatchObject({ replySan: 'Ba4', ply: 6 });
  });

  it('без оценок движка — null', () => {
    expect(gameMoveLists(makeGame({ moves: MOVES }), 'white')).toBeNull();
  });
});
