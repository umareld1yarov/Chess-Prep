import { beforeEach, describe, expect, it } from 'vitest';
import { markPrep, prepKey, readPrep } from './prep-progress';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    },
  };
});

describe('отметки подготовки', () => {
  it('ключ не зависит от порядка и регистра ников', () => {
    expect(
      prepKey([
        { platform: 'lichess', username: 'Ahmed' },
        { platform: 'chesscom', username: 'ahmed_77' },
      ]),
    ).toBe(
      prepKey([
        { platform: 'chesscom', username: 'AHMED_77' },
        { platform: 'lichess', username: 'ahmed' },
      ]),
    );
  });

  it('отметка живёт неделю', () => {
    const DAY = 24 * 60 * 60 * 1000;
    markPrep('k', 'punish', 0);
    markPrep('k', 'game', 5 * DAY);
    expect(readPrep('k', 6 * DAY)).toEqual({ punish: 0, game: 5 * DAY });
    expect(readPrep('k', 8 * DAY)).toEqual({ game: 5 * DAY });
    expect(readPrep('other', 0)).toEqual({});
  });
});
