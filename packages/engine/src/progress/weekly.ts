import type { Game, PlayerAccount, TimeClass } from '../game';
import { playerColor } from '../player';
import { addToPeriod, emptyPeriod, type PeriodTotals } from './period';

/** Сколько недель показываем на графике прогресса. */
export const WEEKLY_WEEKS = 8;
/** Партий за неделю, чтобы точка на графике что-то значила. */
const MIN_WEEK_GAMES = 3;

/** Одна неделя на графике: значения null, если партий за неделю мало. */
export interface WeekPoint {
  /** Начало недели (7 дней, отсчитанных назад от «сейчас»). */
  from: number;
  games: number;
  analyzedGames: number;
  /** Зевков на 100 своих ходов (как в прогрессе). */
  blunders: number | null;
  /** Ошибок и зевков на 100 своих ходов. */
  errors: number | null;
  /** Доля партий с цейтнотом, 0..1. */
  timeTrouble: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function point(from: number, p: PeriodTotals): WeekPoint {
  const analyzed = p.analyzedGames >= MIN_WEEK_GAMES && p.moves > 0;
  return {
    from,
    games: p.games,
    analyzedGames: p.analyzedGames,
    blunders: analyzed ? (100 * p.blunders) / p.moves : null,
    errors: analyzed ? (100 * p.errors) / p.moves : null,
    timeTrouble: p.clockGames >= MIN_WEEK_GAMES ? p.troubleGames / p.clockGames : null,
  };
}

/**
 * Те же показатели, что в прогрессе, по неделям — для графиков. Последняя точка — последние 7 дней,
 * как «эта неделя» в analyzeProgress. Один контроль времени: разные контроли не смешиваем.
 */
export function weeklyProgress(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  timeClass: TimeClass,
  now: number,
  weeks = WEEKLY_WEEKS,
): WeekPoint[] {
  const periods = Array.from({ length: weeks }, () => emptyPeriod());
  const start = now - weeks * 7 * DAY_MS;
  for (const game of games) {
    if (game.timeClass !== timeClass || game.playedAt < start || game.playedAt >= now) continue;
    const color = playerColor(game, accounts);
    if (!color) continue;
    const period = periods[Math.floor((game.playedAt - start) / (7 * DAY_MS))];
    if (period) addToPeriod(period, game, color);
  }
  return periods.map((p, i) => point(start + i * 7 * DAY_MS, p));
}
