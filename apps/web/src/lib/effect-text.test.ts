import { describe, expect, it } from 'vitest';
import { giftGamesLine } from './effect-text';

describe('giftGamesLine', () => {
  const g = (trend: 'better' | 'worse' | 'same' | null, total = 40) => ({
    earlier: { total, punished: total / 2 },
    recent: { total, punished: (total * 3) / 4 },
    trend,
  });

  it('доля наказанных было → стало и вывод', () => {
    expect(giftGamesLine(g('better'))).toBe('Партии: наказали 50% → 75% его ошибок — чаще');
    expect(giftGamesLine(g(null, 8))).toContain('пока мало для вывода');
    expect(giftGamesLine(g(null, 0))).toBe('Партии: мало разобранных, чтобы сравнить недели');
  });
});
