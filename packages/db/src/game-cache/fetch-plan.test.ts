import { describe, expect, it } from 'vitest';
import type { Game } from '@chess-prep/engine';
import { CACHE_FRESH_MS, planFetch, needsClockBackfill } from './fetch-plan';

const NOW = Date.UTC(2026, 11, 7);

describe('planFetch', () => {
  it('игрока ещё не качали — качаем всё', () => {
    expect(planFetch(null, NOW)).toEqual({ kind: 'fetch' });
  });

  it('недавно качали — берём из кеша', () => {
    expect(planFetch({ fetchedAt: NOW - 60_000, newestPlayedAt: NOW - 1e6 }, NOW)).toEqual({
      kind: 'cached',
    });
  });

  it('кеш устарел — докачиваем только новые партии', () => {
    const state = { fetchedAt: NOW - CACHE_FRESH_MS - 1, newestPlayedAt: 1_000 };
    expect(planFetch(state, NOW)).toEqual({ kind: 'fetch', since: 1_001 });
  });

  it('сыграл блиц и через 6 минут зашёл — докачиваем новые партии', () => {
    const state = { fetchedAt: NOW - 6 * 60_000, newestPlayedAt: 1_000 };
    expect(planFetch(state, NOW)).toEqual({ kind: 'fetch', since: 1_001 });
  });

  it('кеш устарел, а партий не было — качаем всё', () => {
    const state = { fetchedAt: NOW - CACHE_FRESH_MS - 1, newestPlayedAt: null };
    expect(planFetch(state, NOW)).toEqual({ kind: 'fetch' });
  });
});

describe('needsClockBackfill', () => {
  const game = (extra: Partial<Game>): Game => ({
    id: 'g',
    platform: 'lichess',
    url: 'u',
    playedAt: 0,
    timeClass: 'blitz',
    timeControl: '180+2',
    rated: true,
    white: { username: 'a' },
    black: { username: 'b' },
    winner: 'draw',
    moves: ['e4'],
    ...extra,
  });

  it('старые партии без часов — перекачать', () => {
    expect(needsClockBackfill([game({}), game({})])).toBe(true);
  });

  it('хоть у одной партии есть часы, по переписке или кеш пуст — не трогать', () => {
    expect(needsClockBackfill([game({}), game({ clocks: [180] })])).toBe(false);
    expect(needsClockBackfill([game({ timeClass: 'correspondence' })])).toBe(false);
    expect(needsClockBackfill([])).toBe(false);
  });
});
