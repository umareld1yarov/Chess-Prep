import { describe, expect, it } from 'vitest';
import type { TimeSection } from '../time/time-trouble';
import { makeGame } from '../testing';
import {
  CALM_HABITS,
  inTimeTrouble,
  thinkSeconds,
  timeHabits,
  troubledStyle,
  TYPICAL_HABITS,
  usualTimeControl,
} from './clock';
import { ratingStyle } from './style';

/** 0.5, затем 0.25 → cos(π/2) = 0: случайность нулевая, время ровно «среднее». */
const median = () => {
  let i = 0;
  return () => (i++ % 2 === 0 ? 0.5 : 0.25);
};
const BLITZ = { base: 180, increment: 0 };

const section = (overrides: Partial<TimeSection>): TimeSection => ({
  timeClass: 'blitz',
  games: 40,
  insufficientData: false,
  troubleGames: 20,
  losses: 15,
  lostOnTime: 5,
  opening: { you: 0.2, opponents: 0.1 },
  errors: { calmMoves: 1000, calmErrors: 50, troubleMoves: 100, troubleErrors: 15 },
  examples: [],
  problems: [],
  ...overrides,
});

describe('timeHabits', () => {
  it('из его партий: доля цейтнотов, дебют, ошибки в цейтноте в 3 раза чаще', () => {
    const h = timeHabits(section({}));
    expect(h.troubleShare).toBe(0.5);
    expect(h.openingShare).toBe(0.2);
    expect(h.troubleErrors).toBeCloseTo(3);
    expect(h.fromGames).toBe(true);
  });

  it('мало партий — типичные; в цейтноте не хуже — множитель 1', () => {
    expect(timeHabits(section({ insufficientData: true }))).toBe(TYPICAL_HABITS);
    expect(timeHabits(undefined)).toBe(TYPICAL_HABITS);
    const calm = section({
      errors: { calmMoves: 1000, calmErrors: 100, troubleMoves: 100, troubleErrors: 2 },
    });
    expect(timeHabits(calm).troubleErrors).toBe(1);
  });
});

describe('troubledStyle', () => {
  it('ошибки и зевки чаще во столько раз', () => {
    const style = ratingStyle(1400);
    const troubled = troubledStyle(style, { ...TYPICAL_HABITS, troubleErrors: 2 });
    expect(troubled.errors.middlegame.blunder).toBeCloseTo(style.errors.middlegame.blunder * 2);
    expect(troubled.spread).toBe(style.spread);
  });
});

describe('thinkSeconds', () => {
  const think = (
    left: number,
    moveNumber: number,
    extra: Partial<Parameters<typeof thinkSeconds>[0]> = {},
  ) =>
    thinkSeconds({
      tc: BLITZ,
      left,
      moveNumber,
      book: false,
      habits: TYPICAL_HABITS,
      random: median(),
      ...extra,
    });

  it('ход из своих партий — быстро', () => {
    expect(think(180, 3, { book: true })).toBeLessThan(2);
  });

  it('дебют — по его доле времени на первые 10 ходов', () => {
    const slow = think(180, 5, { habits: { ...TYPICAL_HABITS, openingShare: 0.3 } });
    expect(slow).toBeCloseTo((180 * 0.3) / 10);
    expect(think(180, 5)).toBeLessThan(slow);
  });

  it('кто часто в цейтноте — тратит больше; в цейтноте — быстро и не больше остатка', () => {
    const calm = think(120, 20, { habits: CALM_HABITS });
    const late = think(120, 20, { habits: { ...TYPICAL_HABITS, troubleShare: 0.6 } });
    expect(late).toBeGreaterThan(calm);
    expect(inTimeTrouble(BLITZ, 12)).toBe(true);
    const hurry = think(12, 30);
    expect(hurry).toBeLessThan(12 * 0.4 + 0.01);
    expect(hurry).toBeGreaterThanOrEqual(0.4);
  });
});

describe('usualTimeControl', () => {
  it('самый частый контроль в классе', () => {
    const games = [
      makeGame({ timeClass: 'blitz', timeControl: '180+0' }),
      makeGame({ timeClass: 'blitz', timeControl: '180+2' }),
      makeGame({ timeClass: 'blitz', timeControl: '180+2' }),
      makeGame({ timeClass: 'rapid', timeControl: '600+0' }),
    ];
    expect(usualTimeControl(games, 'blitz')).toBe('180+2');
    expect(usualTimeControl(games, 'bullet')).toBeNull();
  });
});
