import { describe, expect, it } from 'vitest';
import { parseGameId, positionGame } from './training-focus';

describe('тренировка одной партии', () => {
  it('партия из id позиции и проверка ?game=', () => {
    expect(positionGame({ id: 'chesscom:b1ea32ac-f0ad-11f1:42' })).toBe('b1ea32ac-f0ad-11f1');
    expect(positionGame({ id: 'lichess:AbCd1234:7' })).toBe('AbCd1234');
    expect(parseGameId('AbCd1234')).toBe('AbCd1234');
    expect(parseGameId(['x1', 'x2'])).toBe('x1');
    expect(parseGameId('a b')).toBeUndefined();
    expect(parseGameId(undefined)).toBeUndefined();
  });
});
