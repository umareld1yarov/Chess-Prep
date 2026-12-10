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
    expect(parseMatchupQuery({ me_lichess: 'hero', lichess: '', chesscom: '' })).toMatchObject({
      kind: 'invalid',
      message: 'Укажите ник соперника',
    });
    expect(parseMatchupQuery({ lichess: 'rival' })).toMatchObject({
      kind: 'invalid',
      message: 'Укажите свой ник',
    });
  });

  it('свой ник по ссылке, соперника ещё не вводили — без ошибки', () => {
    expect(parseMatchupQuery({ me_chesscom: 'hero' })).toEqual({
      kind: 'empty',
      query: { me: { chesscom: 'hero' } },
    });
  });

  it('берёт сохранённые аккаунты, если свои ники не введены', () => {
    const saved = [{ platform: 'chesscom' as const, username: 'hero_cc' }];
    expect(parseMatchupQuery({ lichess: 'rival' }, saved)).toMatchObject({
      kind: 'ok',
      me: saved,
      query: { me: { chesscom: 'hero_cc' } },
    });
    // Пустая страница: ошибки нет, свои ники уже в форме.
    expect(parseMatchupQuery({}, saved)).toEqual({
      kind: 'empty',
      query: { me: { chesscom: 'hero_cc' } },
    });
  });

  it('говорит, чей ник неверный', () => {
    expect(parseMatchupQuery({ me_lichess: 'a b', lichess: 'rival' })).toMatchObject({
      kind: 'invalid',
      message: expect.stringMatching(/^Вы: /),
    });
  });
});
