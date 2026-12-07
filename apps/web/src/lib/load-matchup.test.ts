import { describe, expect, it } from 'vitest';
import { parseMatchupQuery } from './load-matchup';

describe('parseMatchupQuery', () => {
  it('пустой запрос', () => {
    expect(parseMatchupQuery({})).toEqual({ kind: 'empty' });
  });

  it('собирает аккаунты обоих игроков', () => {
    expect(parseMatchupQuery({ me_lichess: 'hero', chesscom: 'rival' })).toMatchObject({
      kind: 'ok',
      me: [{ platform: 'lichess', username: 'hero' }],
      opponent: [{ platform: 'chesscom', username: 'rival' }],
    });
  });

  it('требует обоих игроков', () => {
    expect(parseMatchupQuery({ me_lichess: 'hero' })).toMatchObject({
      kind: 'invalid',
      message: 'Укажите ник соперника',
    });
    expect(parseMatchupQuery({ lichess: 'rival' })).toMatchObject({
      kind: 'invalid',
      message: 'Укажите свой ник',
    });
  });

  it('говорит, чей ник неверный', () => {
    expect(parseMatchupQuery({ me_lichess: 'a b', lichess: 'rival' })).toMatchObject({
      kind: 'invalid',
      message: expect.stringMatching(/^Вы: /),
    });
  });
});
