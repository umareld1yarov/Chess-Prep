import { describe, expect, it } from 'vitest';
import type { FastErrors, KeyMoment, LastGameReview, TiltReport } from '@chess-prep/engine';
import { nextGameTip } from './next-game';

const NOW = 1_000_000_000;
const last = (o: Partial<LastGameReview> = {}) =>
  ({ outcome: 'win', playedAt: NOW - 3 * 3600_000, moments: [], ...o }) as LastGameReview;
const habit = { type: 'hanging', group: 'hanging', count: 7, games: 40 } as const;
const calm = { tilts: false } as TiltReport;
const tilted = { tilts: true, baseline: 0.5, afterLoss: { score: 0.35 } } as TiltReport;
const hangingMoment = { kind: 'my-error', mistake: { motif: { type: 'hanging' } } } as KeyMoment;
const fast = {
  significant: true,
  fastMoves: 100,
  fastErrors: 10,
  slowMoves: 400,
  slowErrors: 16,
} as FastErrors;
const base = { habit, tilt: calm, now: NOW, trainHref: '/train?chesscom=me' };

describe('nextGameTip', () => {
  it('свежее поражение при тильте — перерыв', () => {
    const tip = nextGameTip({
      ...base,
      tilt: tilted,
      last: last({ outcome: 'loss', playedAt: NOW - 600_000 }),
    });
    expect(tip?.title).toBe('Сначала перерыв 10–15 минут');
    expect(tip?.text).toContain('35% вместо обычных 50%');
    // Поражение давно — тильт уже ни при чём.
    expect(
      nextGameTip({ ...base, tilt: tilted, last: last({ outcome: 'loss' }) })?.title,
    ).not.toContain('перерыв');
  });

  it('проиграли по времени — часы', () => {
    expect(nextGameTip({ ...base, last: last({ onTime: 'me' }) })?.action?.href).toBe(
      '/train?chesscom=me&focus=time',
    );
  });

  it('привычка в этой партии важнее спешки, спешка важнее общей привычки', () => {
    const inGame = nextGameTip({ ...base, fast, last: last({ moments: [hangingMoment] }) });
    expect(inGame?.text).toBe(
      'В этой партии снова: вы оставляете фигуры без защиты — 7 раз за 40 партий.',
    );
    expect(nextGameTip({ ...base, fast, last: last() })?.text).toContain('ошибок в 2,5 раза чаще');
    expect(nextGameTip({ ...base, last: last() })?.text).toContain('Главное, что стоит вам очков');
    expect(nextGameTip({ ...base, habit: null, last: last() })).toBeNull();
  });

  it('упустили подарок, и это частая история — про подарки (раньше спешки)', () => {
    const many = { total: 50, punished: 25 };
    const tip = nextGameTip({
      ...base,
      fast,
      gifts: many,
      last: last({ gifts: { total: 3, punished: 1 } }),
    });
    expect(tip?.text).toBe(
      'В этой партии вы упустили 2 подарка соперника, а всего наказываете 25 из 50 его ошибок.',
    );
    expect(tip?.action?.href).toBe('/train?chesscom=me&focus=gift');
    // Обычно наказываете — не повод.
    const fine = { total: 50, punished: 40 };
    expect(
      nextGameTip({ ...base, gifts: fine, last: last({ gifts: { total: 3, punished: 1 } }) })
        ?.title,
    ).not.toContain('оставил');
  });
});
