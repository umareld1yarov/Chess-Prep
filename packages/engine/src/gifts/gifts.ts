import type { Color, Game, PlayerAccount } from '../game';
import { gameMemo } from '../game-memo';
import { findMistakes } from '../mistakes/find-mistakes';
import { punishChecks } from '../opponent-bot/punish';
import { playerColor } from '../player';
import { PROGRESS_BASELINE_DAYS, PROGRESS_WINDOW_DAYS, type Trend } from '../progress/progress';
import { proportionZ, Z_SIGNIFICANT } from '../progress/stats';

/** Подарки соперника: его ошибки и зевки, и сколько из них вы наказали следующим ходом. */
export interface Gifts {
  total: number;
  punished: number;
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/** Проверка ответов переигрывает партию — запоминаем между запросами, как разбор ошибок. */
const memo = gameMemo<Gifts | null>();

/**
 * Подарки в одной партии: серьёзные ошибки соперника (без шума «лучший = сыгранный»)
 * с вашим ответом — наказали, если ответ не потерял подаренное. null — партия не разобрана.
 */
export function gameGifts(game: Game, color: Color): Gifts | null {
  return memo(game, color, () => computeGifts(game, color));
}

function computeGifts(game: Game, color: Color): Gifts | null {
  const theirs = findMistakes(game, opposite(color));
  if (!theirs) return null;
  const plies = theirs.mistakes
    .filter((m) => m.kind !== 'inaccuracy' && m.bestSan !== m.san)
    .map((m) => m.ply);
  const checks = punishChecks(game, color, plies);
  return { total: checks.length, punished: checks.filter((c) => c.punished).length };
}

/** Подарки за все разобранные партии игрока с момента `since` (мс; по умолчанию — все). */
export function giftStats(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  since = 0,
  until = Infinity,
): Gifts & { games: number } {
  const sum = { total: 0, punished: 0, games: 0 };
  for (const game of games) {
    if (game.playedAt < since || game.playedAt >= until) continue;
    const color = playerColor(game, accounts);
    const gifts = color && gameGifts(game, color);
    if (!gifts) continue;
    sum.games += 1;
    sum.total += gifts.total;
    sum.punished += gifts.punished;
  }
  return sum;
}

/**
 * Подарки упускаете часто: от 20 ошибок соперника, и хотя бы 40% не наказаны. Тогда это
 * привычка, которую стоит тренировать (совет на партию, позиции в тренировке на сегодня).
 */
export function missesGifts(g: Gifts): boolean {
  return g.total >= MIN_GIFTS && (g.total - g.punished) / g.total >= MISSED_SHARE;
}

const MISSED_SHARE = 0.4;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Подарков в каждом периоде, чтобы сравнивать. */
const MIN_GIFTS = 20;
/** Меньше 10 процентных пунктов — не повод для вывода. */
const MIN_CHANGE = 0.1;

/** Подарки: последние 7 дней против 4 недель до них; trend null — мало данных для вывода. */
export interface GiftTrend {
  recent: Gifts;
  earlier: Gifts;
  trend: Trend | null;
}

export function giftTrend(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  now: number,
): GiftTrend {
  const since = now - PROGRESS_WINDOW_DAYS * DAY_MS;
  const recent = giftStats(games, accounts, since, now + 1);
  const earlier = giftStats(games, accounts, since - PROGRESS_BASELINE_DAYS * DAY_MS, since);
  if (recent.total < MIN_GIFTS || earlier.total < MIN_GIFTS)
    return { recent, earlier, trend: null };
  const z = proportionZ(earlier.punished, earlier.total, recent.punished, recent.total);
  const delta = recent.punished / recent.total - earlier.punished / earlier.total;
  const trend: Trend =
    Math.abs(z) < Z_SIGNIFICANT || Math.abs(delta) < MIN_CHANGE
      ? 'same'
      : delta > 0
        ? 'better'
        : 'worse';
  return { recent, earlier, trend };
}
