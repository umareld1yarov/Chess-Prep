import { describe, expect, it } from 'vitest';
import { CACHE_FRESH_MS, planFetch } from './fetch-plan';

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

  it('кеш устарел, а партий не было — качаем всё', () => {
    const state = { fetchedAt: NOW - CACHE_FRESH_MS - 1, newestPlayedAt: null };
    expect(planFetch(state, NOW)).toEqual({ kind: 'fetch' });
  });
});
