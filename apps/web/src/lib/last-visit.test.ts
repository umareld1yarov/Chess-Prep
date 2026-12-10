import { describe, expect, it } from 'vitest';
import { resolveVisit } from './last-visit';

const HOUR = 60 * 60 * 1000;

describe('resolveVisit', () => {
  it('первый заход: сравнивать не с чем, запоминаем сейчас', () => {
    expect(resolveVisit({ last: null, session: null }, 10 * HOUR)).toEqual({
      prev: null,
      session: { prev: null, seen: 10 * HOUR },
      last: 10 * HOUR,
    });
  });

  it('новый заход сравнивается с прошлым', () => {
    expect(resolveVisit({ last: 1 * HOUR, session: null }, 30 * HOUR).prev).toBe(1 * HOUR);
  });

  it('в той же вкладке (обновился отчёт) прошлый заход не сдвигается', () => {
    const session = { prev: 1 * HOUR, seen: 30 * HOUR };
    const r = resolveVisit({ last: 30 * HOUR, session }, 30.5 * HOUR);
    expect(r.prev).toBe(1 * HOUR);
    expect(r.session).toEqual({ prev: 1 * HOUR, seen: 30.5 * HOUR });
  });

  it('вкладка простояла дольше 2 часов — это новый заход', () => {
    const session = { prev: 1 * HOUR, seen: 30 * HOUR };
    expect(resolveVisit({ last: 30 * HOUR, session }, 40 * HOUR).prev).toBe(30 * HOUR);
  });
});
