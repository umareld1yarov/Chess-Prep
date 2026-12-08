import { describe, expect, it } from 'vitest';
import { json, mockFetch } from '../testing';
import { fetchChessComGames } from './fetch';

const PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[White "Hero"]
[Black "Villain"]
[Result "1-0"]
[ECO "B22"]
[ECOUrl "https://www.chess.com/openings/Sicilian-Defense-Alapin-Variation-2...Nf6"]

1. e4 {[%clk 0:02:59.9]} 1... c5 {[%clk 0:02:59]} 2. c3 {[%clk 0:02:58]} 2... Nf6 {[%clk 0:02:57]} 1-0`;

function game(id: string, endTime: number, extra: Record<string, unknown> = {}) {
  return {
    url: `https://www.chess.com/game/live/${id}`,
    uuid: id,
    pgn: PGN,
    time_control: '180+2',
    end_time: endTime,
    rated: true,
    time_class: 'blitz',
    rules: 'chess',
    white: { username: 'Hero', rating: 1500, result: 'win' },
    black: { username: 'Villain', rating: 1480, result: 'resigned' },
    ...extra,
  };
}

const API = 'https://api.chess.com/pub/player/hero/games';

function routes() {
  return mockFetch({
    [`${API}/archives`]: json({ archives: [`${API}/2026/10`, `${API}/2026/11`] }),
    [`${API}/2026/11`]: json({
      games: [
        game('n1', 1794000000),
        game('n2', 1794100000, {
          white: { username: 'Hero', result: 'timeout' },
          black: { username: 'V', result: 'win' },
        }),
        game('n3', 1794200000, { rules: 'chess960' }),
        { nonsense: true },
      ],
    }),
    [`${API}/2026/10`]: json({ games: [game('o1', 1791000000, { time_class: 'daily' })] }),
  });
}

describe('fetchChessComGames', () => {
  it('идёт по архивам от свежих к старым и приводит партии к единому типу', async () => {
    const fetchFn = routes();
    const games = await fetchChessComGames('Hero', { max: 10, fetchFn, userAgent: 'test-agent' });

    expect(games.map((g) => g.id)).toEqual(['n2', 'n1', 'o1']);
    expect(games[1]).toEqual({
      id: 'n1',
      platform: 'chesscom',
      url: 'https://www.chess.com/game/live/n1',
      playedAt: 1794000000000,
      timeClass: 'blitz',
      timeControl: '180+2',
      rated: true,
      white: { username: 'Hero', rating: 1500 },
      black: { username: 'Villain', rating: 1480 },
      winner: 'white',
      moves: ['e4', 'c5', 'c3', 'Nf6'],
      clocks: [179.9, 179, 178, 177],
      opening: {
        eco: 'B22',
        name: 'https://www.chess.com/openings/Sicilian-Defense-Alapin-Variation-2...Nf6',
      },
    });
    expect(games[0]).toMatchObject({ winner: 'black', lostOnTime: 'white' });
    expect(games[1]).not.toHaveProperty('lostOnTime');
    expect(games[2]!.timeClass).toBe('correspondence');
  });

  it('останавливается, когда набрано max партий', async () => {
    const fetchFn = routes();
    const games = await fetchChessComGames('hero', { max: 1, fetchFn });
    expect(games.map((g) => g.id)).toEqual(['n2']);
    expect(fetchFn.calls).toHaveLength(2);
  });

  it('повторяет запрос после сетевого сбоя', async () => {
    const ok = routes();
    let failures = 1;
    const flaky: typeof fetch = (input, init) => {
      if (failures-- > 0) return Promise.reject(new TypeError('terminated'));
      return ok(input, init);
    };
    const games = await fetchChessComGames('hero', { max: 1, fetchFn: flaky });
    expect(games).toHaveLength(1);
  });

  it('после второго сбоя сообщает о сетевой ошибке', async () => {
    const broken: typeof fetch = () => Promise.reject(new TypeError('terminated'));
    await expect(fetchChessComGames('hero', { max: 1, fetchFn: broken })).rejects.toThrow(
      'Сетевая ошибка при загрузке с Chess.com',
    );
  });
});
