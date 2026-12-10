import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Attempt } from '@chess-prep/engine';

const KEY = 'chess-prep:training-attempts';
const attempt = (day: string, correct = true): Attempt => ({ day, correct, themes: ['hanging'] });

function stubStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
  });
  return store;
}

/** Модуль хранит историю в себе — для каждого теста загружаем заново. */
async function fresh() {
  vi.resetModules();
  return import('./training-history');
}

beforeEach(() => vi.unstubAllGlobals());

describe('история тренировки гостя', () => {
  it('читает только правильные записи из localStorage и дописывает новые', async () => {
    const store = stubStorage({
      [KEY]: JSON.stringify([attempt('2026-12-10'), { day: 1 }, null, 'x']),
    });
    const h = await fresh();
    h.initHistory(null);
    h.addAttempt(attempt('2026-12-11', false));
    const saved = JSON.parse(store.get(KEY) ?? '[]') as Attempt[];
    expect(saved.map((a) => a.day)).toEqual(['2026-12-10', '2026-12-11']);
  });

  it('битый JSON — пустая история, а не ошибка', async () => {
    const store = stubStorage({ [KEY]: '{oops' });
    const h = await fresh();
    h.initHistory(null);
    h.addAttempt(attempt('2026-12-11'));
    expect(JSON.parse(store.get(KEY) ?? '[]')).toHaveLength(1);
  });

  it('вошедшему история с сервера, в браузер не пишется', async () => {
    const store = stubStorage();
    const h = await fresh();
    h.initHistory([attempt('2026-12-09')]);
    h.addAttempt(attempt('2026-12-11'));
    expect(store.has(KEY)).toBe(false);
  });
});
