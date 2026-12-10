import { describe, expect, it } from 'vitest';
import { moveUrl } from './move-url';

describe('moveUrl', () => {
  it('партия сразу на нужном ходу: Lichess — #N, Chess.com — ?move=N', () => {
    expect(moveUrl({ url: 'https://lichess.org/abcd1234', ply: 30 })).toBe(
      'https://lichess.org/abcd1234#31',
    );
    expect(moveUrl({ url: 'https://www.chess.com/game/live/189078307470', ply: 30 })).toBe(
      'https://www.chess.com/game/live/189078307470?move=31',
    );
    expect(moveUrl({ url: 'https://example.com/g/1', ply: 3 })).toBe('https://example.com/g/1');
  });
});
