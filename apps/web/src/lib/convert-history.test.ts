import { describe, expect, it } from 'vitest';
import { compareRuns, EMPTY_HISTORY, parseHistory, withPosition, withRun } from './convert-history';

describe('история «Доведи до победы»', () => {
  it('разбирает сохранённое и отбрасывает мусор', () => {
    expect(parseHistory(null)).toEqual(EMPTY_HISTORY);
    expect(parseHistory('{')).toEqual(EMPTY_HISTORY);
    expect(parseHistory('[1,2]')).toEqual(EMPTY_HISTORY);
    const raw = JSON.stringify({
      runs: [
        { at: 1, won: 1, total: 5 },
        { at: 2, won: 6, total: 5 },
        { at: 3, won: 0, total: 0 },
        'x',
      ],
      positions: { a: true, b: 'да', c: false },
    });
    expect(parseHistory(raw)).toEqual({
      runs: [{ at: 1, won: 1, total: 5 }],
      positions: { a: true, c: false },
    });
  });

  it('помнит последний результат позиции и последние сессии', () => {
    let h = withPosition(EMPTY_HISTORY, 'a', false);
    h = withPosition(h, 'b', true);
    h = withPosition(h, 'a', true);
    expect(h.positions).toEqual({ b: true, a: true });
    for (let i = 0; i < 25; i++) h = withRun(h, { at: i, won: 1, total: 5 });
    expect(h.runs).toHaveLength(20);
    expect(h.runs[0]?.at).toBe(5);
  });

  it('сравнивает с прошлой сессией по доле', () => {
    expect(compareRuns({ won: 3, total: 5 }, undefined)).toBeNull();
    expect(compareRuns({ won: 3, total: 5 }, { at: 1, won: 1, total: 5 })).toEqual({
      text: 'В прошлый раз — 1 из 5',
      tone: 'better',
    });
    expect(compareRuns({ won: 1, total: 4 }, { at: 1, won: 2, total: 5 })?.tone).toBe('worse');
    expect(compareRuns({ won: 2, total: 4 }, { at: 1, won: 1, total: 2 })?.tone).toBe('same');
  });
});
