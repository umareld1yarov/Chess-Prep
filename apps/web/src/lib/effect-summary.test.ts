import { describe, expect, it } from 'vitest';
import type { Attempt, ProgressSection } from '@chess-prep/engine';
import { effectSummary } from './effect-summary';

/** Прогресс основного контроля: частота темы в партиях было → стало и вывод. */
function section(trends: Record<string, 'better' | 'worse' | 'same'>): ProgressSection {
  return {
    metrics: Object.entries(trends).map(([key, trend]) => ({
      key,
      earlier: 2,
      recent: trend === 'better' ? 1 : trend === 'worse' ? 3 : 2,
      trend,
    })),
  } as unknown as ProgressSection;
}

const tries = (theme: string, n: number): Attempt[] =>
  Array.from({ length: n }, (_, i) => ({
    day: `2026-12-0${(i % 9) + 1}`,
    correct: true,
    themes: [theme],
  }));

describe('effectSummary', () => {
  it('нечего сравнивать — без цифры, с подсказкой начать', () => {
    expect(effectSummary([], undefined)).toMatchObject({ value: null, tone: 'neutral' });
  });

  it('тему тренировали, и в партиях ошибка реже — «1 из 2», зелёным', () => {
    const s = section({ hanging: 'better', tactics: 'same' });
    expect(effectSummary(tries('hanging', 6), s)).toMatchObject({ value: '1 из 2', tone: 'good' });
  });

  it('в партиях стало хуже — красным', () => {
    const s = section({ hanging: 'worse', tactics: 'same' });
    expect(effectSummary(tries('hanging', 6), s)).toMatchObject({ value: '1 из 2', tone: 'bad' });
  });

  it('в партиях реже, но тему не тренировали — заслуга не тренировки', () => {
    const s = section({ hanging: 'better' });
    expect(effectSummary([], s)).toMatchObject({ value: '1 из 1', tone: 'neutral' });
  });

  it('темы есть, но ничего не решали и разницы нет — без цифры', () => {
    const s = section({ hanging: 'same', tactics: 'same' });
    expect(effectSummary([], s)).toMatchObject({ value: null });
    expect(effectSummary([], s).note).toContain('ещё не тренировали');
  });
});
