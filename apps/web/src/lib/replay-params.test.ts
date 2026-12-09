import { describe, expect, it } from 'vitest';
import type { Game } from '@chess-prep/engine';
import { parseReplayParams, replayHref, replayPly } from './replay-params';

const game = { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'] } as Game;

describe('replay params', () => {
  it('разбирает партию и полуход, мусор отбрасывает', () => {
    expect(parseReplayParams({ game: 'abc123', ply: '14' })).toEqual({ gameId: 'abc123', ply: 14 });
    expect(parseReplayParams({ game: 'a b', ply: '-3' })).toEqual({ ply: 0 });
  });

  it('адрес с никами', () => {
    expect(replayHref({ chesscom: 'me' }, 'g1', 4)).toBe('/me/replay?chesscom=me&game=g1&ply=4');
  });

  it('полуход — на вашем ходу и в пределах партии', () => {
    expect(replayPly(game, 'white', 2)).toBe(2);
    expect(replayPly(game, 'white', 3)).toBe(2);
    expect(replayPly(game, 'black', 0)).toBe(1);
    expect(replayPly(game, 'black', 99)).toBe(3);
    expect(replayPly(game, 'white', 99)).toBe(4);
  });
});
