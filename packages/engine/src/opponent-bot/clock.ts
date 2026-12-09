import type { Game, TimeClass } from '../game';
import { troubleThreshold, type TimeControl } from '../time/clock-moves';
import type { TimeSection } from '../time/time-trouble';
import type { BotStyle } from './style';

/** Как соперник обращается со временем — из его партий с часами (или типично для всех). */
export interface TimeHabits {
  /** Доля партий, где он попадал в цейтнот (0..1). */
  troubleShare: number;
  /** Доля стартового времени на первые 10 ходов; null — не знаем. */
  openingShare: number | null;
  /** Во сколько раз чаще он ошибается в цейтноте, чем в спокойной игре (≥ 1). */
  troubleErrors: number;
  /** Множитель ошибок — из его разобранных партий (иначе типичный). */
  errorsFromGames: boolean;
  /** Привычки взяты из его партий, а не типичные. */
  fromGames: boolean;
}

/** Типичный игрок: в цейтноте ошибается в полтора раза чаще, попадает в него в каждой пятой. */
export const TYPICAL_HABITS: TimeHabits = {
  troubleShare: 0.2,
  openingShare: null,
  troubleErrors: 1.5,
  errorsFromGames: false,
  fromGames: false,
};
/** «Сложнее» — без его привычек: время делит ровно, в цейтноте почти не сыплется. */
export const CALM_HABITS: TimeHabits = {
  troubleShare: 0,
  openingShare: null,
  troubleErrors: 1.2,
  errorsFromGames: false,
  fromGames: false,
};

const MAX_TROUBLE_ERRORS = 3;

/** Привычки по его разделу времени в контроле; мало партий — типичные. */
export function timeHabits(section?: TimeSection): TimeHabits {
  if (!section || section.insufficientData) return TYPICAL_HABITS;
  const e = section.errors;
  const calm = e && e.calmMoves > 0 ? e.calmErrors / e.calmMoves : 0;
  const trouble = e && e.troubleMoves > 0 ? e.troubleErrors / e.troubleMoves : 0;
  const ratio = e && calm > 0 ? trouble / calm : TYPICAL_HABITS.troubleErrors;
  return {
    troubleShare: section.games > 0 ? section.troubleGames / section.games : 0,
    openingShare: section.opening?.you ?? null,
    troubleErrors: Math.min(MAX_TROUBLE_ERRORS, Math.max(1, ratio)),
    errorsFromGames: e !== null && calm > 0,
    fromGames: true,
  };
}

/** В цейтноте бот ошибается во столько раз чаще, сколько показывают его партии. */
export function troubledStyle(style: BotStyle, habits: TimeHabits): BotStyle {
  const k = habits.troubleErrors;
  const errors = Object.fromEntries(
    Object.entries(style.errors).map(([phase, e]) => [
      phase,
      { mistake: e.mistake * k, blunder: e.blunder * k },
    ]),
  ) as BotStyle['errors'];
  return { ...style, errors };
}

export const inTimeTrouble = (tc: TimeControl, left: number) => left < troubleThreshold(tc);

/** Минимум на ход: даже заранее известный ход надо сделать рукой. */
const MIN_SECONDS = 0.4;
const OPENING_MOVES = 10;
/** Типичная доля стартового времени на первые 10 ходов. */
const TYPICAL_OPENING = 0.12;
/** Разброс времени на ход: иногда задумывается сильно дольше обычного. */
const SPREAD = 0.6;

/** Нормальное случайное число из двух равномерных (Бокс — Мюллер). */
function gaussian(random: () => number): number {
  const u = Math.max(random(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

/**
 * Сколько секунд бот думает над ходом — как человек: ходы из своих партий — быстро,
 * дальше — остаток времени на оставшиеся ходы плюс добавление, со случайными долгими
 * раздумьями. Кто часто попадает в цейтнот, тратит больше (и правда в него попадает),
 * а в цейтноте ходит быстро. Может и не успеть — тогда проиграет по времени.
 */
export function thinkSeconds(input: {
  tc: TimeControl;
  /** Сколько у него на часах, секунды. */
  left: number;
  /** Номер его хода (1, 2, …). */
  moveNumber: number;
  /** Ход из его партий: его он знает. */
  book: boolean;
  habits: TimeHabits;
  random: () => number;
}): number {
  const { tc, left, moveNumber, book, habits, random } = input;
  const noise = Math.exp(gaussian(random) * SPREAD);
  if (book) return Math.max(MIN_SECONDS, tc.base * 0.006 * noise);
  const pace = 1 + habits.troubleShare;
  let mean: number;
  if (moveNumber <= OPENING_MOVES) {
    mean = (tc.base * (habits.openingShare ?? TYPICAL_OPENING)) / OPENING_MOVES;
  } else {
    const movesLeft = Math.max(15, 45 - moveNumber);
    mean = (left / movesLeft) * pace + tc.increment * 0.8;
  }
  const trouble = inTimeTrouble(tc, left);
  const cap = trouble ? left * 0.4 + tc.increment * 0.5 : left * 0.25;
  return Math.max(MIN_SECONDS, Math.min(mean * noise, cap));
}

/** Самый частый контроль (например, "600+0") среди партий этого класса; null — нет партий. */
export function usualTimeControl(games: readonly Game[], timeClass: TimeClass): string | null {
  const counts = new Map<string, number>();
  for (const g of games) {
    if (g.timeClass !== timeClass) continue;
    counts.set(g.timeControl, (counts.get(g.timeControl) ?? 0) + 1);
  }
  let best: string | null = null;
  for (const [tc, n] of counts) if (best === null || n > (counts.get(best) ?? 0)) best = tc;
  return best;
}
