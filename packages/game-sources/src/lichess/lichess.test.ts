import { describe, expect, it } from 'vitest';
import { PlayerNotFoundError, RateLimitedError } from '../errors';
import { mockFetch } from '../testing';
import { fetchLichessGames, lichessGamesUrl } from './fetch';

const base = {
  rated: true,
  variant: 'standard',
  speed: 'blitz',
  createdAt: 1767225600000,
  status: 'resign',
  players: {
    white: { user: { name: 'Hero' }, rating: 2010 },
    black: { user: { name: 'Villain' }, rating: 1990 },
  },
  winner: 'white',
  opening: { eco: 'C60', name: 'Ruy Lopez' },
  moves: 'e4 e5 Nf3 Nc6 Bb5',
  clock: { initial: 180, increment: 2 },
};

const lines = [
  { ...base, id: 'aaa' },
  { ...base, id: 'bbb', status: 'draw', winner: undefined, speed: 'ultraBullet' },
  { ...base, id: 'ccc', variant: 'chess960' },
  { ...base, id: 'ddd', status: 'aborted', moves: '' },
  {
    ...base,
    id: 'eee',
    players: { white: { aiLevel: 3 }, black: base.players.black },
    analysis: [
      { eval: 18 },
      { eval: 25 },
      { eval: 90, best: 'g8f6', variation: 'Nf6 Nc3 Bb4' },
      { mate: -4 },
    ],
  },
  {
    ...base,
    id: 'fff',
    status: 'outoftime',
    winner: 'black',
    clocks: [18003, 18003, 17550, 16020, 120],
  },
  { broken: true },
];

/** NDJSON, разрезанный на куски посреди строк — как в реальном стриме. */
function ndjsonResponse(items: unknown[]): Response {
  const text = items.map((i) => JSON.stringify(i)).join('\n') + '\n';
  const bytes = new TextEncoder().encode(text);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 37) controller.enqueue(bytes.slice(i, i + 37));
      controller.close();
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson' } });
}

describe('fetchLichessGames', () => {
  it('читает стрим и приводит партии к единому типу', async () => {
    const fetchFn = mockFetch({
      'https://lichess.org/api/games/user/hero': () => ndjsonResponse(lines),
    });
    const games = await fetchLichessGames('hero', { max: 10, fetchFn });

    expect(games.map((g) => g.id)).toEqual(['aaa', 'bbb', 'eee', 'fff']);
    expect(games[0]).toEqual({
      id: 'aaa',
      platform: 'lichess',
      url: 'https://lichess.org/aaa',
      playedAt: 1767225600000,
      timeClass: 'blitz',
      timeControl: '180+2',
      rated: true,
      white: { username: 'Hero', rating: 2010 },
      black: { username: 'Villain', rating: 1990 },
      winner: 'white',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
      opening: { eco: 'C60', name: 'Ruy Lopez' },
    });
    expect(games[1]).toMatchObject({ winner: 'draw', timeClass: 'bullet' });
    expect(games[2]!.white.username).toBe('Stockfish (уровень 3)');
    expect(games[2]!.evals).toEqual([
      { cp: 18 },
      { cp: 25 },
      { cp: 90, best: 'g8f6', line: ['Nf6', 'Nc3', 'Bb4'] },
      { mate: -4 },
    ]);
    expect(games[0]).not.toHaveProperty('evals');
    expect(games[3]).toMatchObject({
      clocks: [180.03, 180.03, 175.5, 160.2, 1.2],
      lostOnTime: 'white',
    });
  });

  it('передаёт параметры выгрузки', () => {
    const url = new URL(lichessGamesUrl('hero', { max: 50, since: 123 }));
    expect(url.searchParams.get('max')).toBe('50');
    expect(url.searchParams.get('since')).toBe('123');
    expect(url.searchParams.get('opening')).toBe('true');
    expect(url.searchParams.get('clocks')).toBe('true');
  });

  it('различает «нет игрока» и «слишком много запросов»', async () => {
    const notFound = mockFetch({});
    await expect(fetchLichessGames('nobody', { max: 1, fetchFn: notFound })).rejects.toBeInstanceOf(
      PlayerNotFoundError,
    );
    const limited = mockFetch({ 'https://lichess.org': () => new Response('', { status: 429 }) });
    await expect(fetchLichessGames('hero', { max: 1, fetchFn: limited })).rejects.toBeInstanceOf(
      RateLimitedError,
    );
  });
});
