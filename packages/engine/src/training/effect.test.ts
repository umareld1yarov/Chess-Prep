import { describe, expect, it } from 'vitest';
import type { ProgressMetric, ProgressSection } from '../progress/progress';
import { giftEffect, themeEffect, trainingEffects } from './effect';
import type { Attempt } from './streak';

const tries = (pattern: string, theme = 'hanging'): Attempt[] =>
  [...pattern].map((c) => ({ day: '2026-12-10', correct: c === '1', themes: [theme] }));

const section = (metric: Partial<ProgressMetric>): ProgressSection =>
  ({
    metrics: [
      { key: 'hanging', earlier: 3, recent: 1.5, lowerIsBetter: true, trend: 'same', ...metric },
    ],
  }) as ProgressSection;

describe('themeEffect', () => {
  it('в партиях реже — работает; точность — половины попыток', () => {
    const e = themeEffect('hanging', tries('0000000000111111111111'), section({ trend: 'better' }));
    expect(e).toMatchObject({
      verdict: 'works',
      earlier: { solved: 1, total: 11 },
      recent: { solved: 11, total: 11 },
      trainingTrend: 'better',
      attempts: 22,
    });
  });

  it('в тренировке лучше, в партиях без вывода — «только в тренировке»', () => {
    const e = themeEffect('hanging', tries('0000000000111111111111'), section({}));
    expect(e.verdict).toBe('training-only');
  });

  it('мало попыток и нет партий — пока не ясно; в партиях чаще — хуже', () => {
    expect(themeEffect('hanging', tries('0101'), undefined)).toMatchObject({
      verdict: 'unclear',
      earlier: null,
      trainingTrend: null,
    });
    expect(themeEffect('hanging', [], section({ trend: 'worse' })).verdict).toBe('worse');
    expect(themeEffect('hanging', [], section({ trend: 'better' })).verdict).toBe('games-better');
    // Пара попыток — ещё не «тренировали»: заслугу тренировке не приписываем.
    expect(themeEffect('hanging', tries('11'), section({ trend: 'better' })).verdict).toBe(
      'games-better',
    );
  });

  it('случайная разница в точности — «same»', () => {
    const e = themeEffect('hanging', tries('1010101011010110'), undefined);
    expect(e.trainingTrend).toBe('same');
  });

  it('темы без попыток и без данных из партий не показываем', () => {
    const effects = trainingEffects(tries('11', 'mate'), section({}));
    expect(effects.map((e) => e.theme)).toEqual(['hanging', 'mate']);
  });
});

describe('giftEffect', () => {
  const trend = (t: 'better' | 'worse' | 'same' | null) => ({
    earlier: { total: 40, punished: 20 },
    recent: { total: 40, punished: 32 },
    trend: t,
  });

  it('в партиях наказываете чаще: тренировали — «работает», нет — «в партиях лучше»', () => {
    expect(giftEffect(tries('1111100000', 'gift'), trend('better')).verdict).toBe('works');
    expect(giftEffect(tries('11', 'gift'), trend('better')).verdict).toBe('games-better');
    expect(giftEffect(tries('1111111111', 'hanging'), trend('better')).attempts).toBe(0);
    expect(giftEffect([], trend('worse')).verdict).toBe('worse');
    expect(giftEffect([], trend(null)).verdict).toBe('unclear');
  });
});
