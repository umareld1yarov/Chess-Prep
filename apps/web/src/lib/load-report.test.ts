import { describe, expect, it } from 'vitest';
import { parseQuery } from './load-report';

describe('parseQuery', () => {
  it('пустой запрос', () => {
    expect(parseQuery({})).toEqual({ kind: 'empty' });
    expect(parseQuery({ lichess: '' })).toEqual({ kind: 'empty' });
  });

  it('собирает аккаунты с обеих платформ', () => {
    expect(parseQuery({ lichess: ' Hero ', chesscom: 'hero_cc' })).toMatchObject({
      kind: 'ok',
      accounts: [
        { platform: 'lichess', username: 'Hero' },
        { platform: 'chesscom', username: 'hero_cc' },
      ],
    });
  });

  it('отклоняет недопустимые ники', () => {
    expect(parseQuery({ lichess: 'a b/c' })).toMatchObject({ kind: 'invalid' });
  });
});
