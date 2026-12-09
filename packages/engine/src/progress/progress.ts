import type { Game, Platform, PlayerAccount, TimeClass } from '../game';
import type { GamePhase } from '../mistakes/phase';
import { playerColor } from '../player';
import { MOTIF_GROUPS, type MotifGroup } from '../mistakes/motif-group';
import { addToPeriod, emptyPeriod, type PeriodTotals } from './period';
import { proportionZ, rateZ, Z_SIGNIFICANT } from './stats';

/** «Свежий» период — последние 7 дней (неделя плана). */
export const PROGRESS_WINDOW_DAYS = 7;
/** С чем сравниваем: партии за 4 недели до свежего периода (из скачанных). */
export const PROGRESS_BASELINE_DAYS = 28;
/** Разобранных партий в каждом периоде, чтобы сравнивать ошибки. */
export const PROGRESS_MIN_ANALYZED = 8;
/** Партий с часами в каждом периоде, чтобы сравнивать цейтноты. */
export const PROGRESS_MIN_GAMES = 10;
/** Своих ходов за период: всего и в фазе — иначе частота ошибок ничего не значит. */
const MIN_MOVES = 150;
const MIN_PHASE_MOVES = 30;
/** Даже неслучайное изменение меньше 15% — не повод для вывода. */
const MIN_RELATIVE = 0.15;
const MIN_TROUBLE_CHANGE = 0.1;
/** Рейтинг: меньше ±15 за неделю — пара партий туда-сюда. */
const MIN_RATING_CHANGE = 15;

export type ProgressKey = 'blunders' | 'errors' | GamePhase | MotifGroup | 'timeTrouble' | 'rating';
export type Trend = 'better' | 'worse' | 'same';

export interface ProgressMetric {
  key: ProgressKey;
  /**
   * Ошибки, зевки, фазы и темы ошибок — на 100 своих ходов; timeTrouble — доля партий
   * с цейтнотом 0..1; rating — рейтинг в последней партии периода.
   */
  earlier: number | null;
  recent: number | null;
  lowerIsBetter: boolean;
  /**
   * null — данных мало хотя бы в одном периоде; 'same' — разница могла получиться случайно
   * при таком числе партий или слишком мала.
   */
  trend: Trend | null;
}

export interface ProgressPeriod {
  from: number | null;
  to: number | null;
  games: number;
  analyzedGames: number;
}

export interface ProgressSection {
  timeClass: TimeClass;
  earlier: ProgressPeriod;
  recent: ProgressPeriod;
  /** Площадка, по которой показан рейтинг (где больше партий за неделю); null — рейтинга нет. */
  ratingPlatform: Platform | null;
  metrics: ProgressMetric[];
}

export interface ProgressReport {
  /** Граница периодов: партии с этого момента — «свежие». */
  since: number;
  sections: ProgressSection[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

function trendOf(z: number, delta: number, minDelta: number, lowerIsBetter: boolean): Trend {
  if (Math.abs(z) < Z_SIGNIFICANT || Math.abs(delta) < minDelta) return 'same';
  return delta < 0 === lowerIsBetter ? 'better' : 'worse';
}

/** Ошибок на 100 своих ходов; вывод — только если разница не похожа на случайную. */
function rateMetric(
  key: ProgressKey,
  count: (p: PeriodTotals) => number,
  moves: (p: PeriodTotals) => number,
  minMoves: number,
  e: PeriodTotals,
  r: PeriodTotals,
): ProgressMetric {
  const ok = (p: PeriodTotals) => p.analyzedGames >= PROGRESS_MIN_ANALYZED && moves(p) >= minMoves;
  const rate = (p: PeriodTotals) => (ok(p) ? (100 * count(p)) / moves(p) : null);
  const earlier = rate(e);
  const recent = rate(r);
  const trend =
    earlier === null || recent === null
      ? null
      : trendOf(
          rateZ(count(e), moves(e), count(r), moves(r)),
          recent - earlier,
          MIN_RELATIVE * earlier,
          true,
        );
  return { key, earlier, recent, lowerIsBetter: true, trend };
}

function troubleMetric(e: PeriodTotals, r: PeriodTotals): ProgressMetric {
  const share = (p: PeriodTotals) =>
    p.clockGames >= PROGRESS_MIN_GAMES ? p.troubleGames / p.clockGames : null;
  const earlier = share(e);
  const recent = share(r);
  const z = proportionZ(e.troubleGames, e.clockGames, r.troubleGames, r.clockGames);
  const trend =
    earlier === null || recent === null
      ? null
      : trendOf(z, recent - earlier, MIN_TROUBLE_CHANGE, true);
  return { key: 'timeTrouble', earlier, recent, lowerIsBetter: true, trend };
}

/** Площадка для рейтинга: есть в обоих периодах, больше всего партий за неделю. */
function ratingPlatformOf(e: PeriodTotals, r: PeriodTotals): Platform | null {
  const both = (Object.keys(r.rating) as Platform[]).filter((p) => e.rating[p]);
  both.sort((a, b) => (r.rating[b]?.games ?? 0) - (r.rating[a]?.games ?? 0));
  return both[0] ?? null;
}

/** Рейтинг: последняя партия до недели → последняя партия недели. Итог роста, а не очки. */
function ratingMetric(platform: Platform | null, e: PeriodTotals, r: PeriodTotals): ProgressMetric {
  const earlier = platform ? (e.rating[platform]?.value ?? null) : null;
  const recent = platform ? (r.rating[platform]?.value ?? null) : null;
  const trend =
    earlier === null || recent === null
      ? null
      : trendOf(Infinity, recent - earlier, MIN_RATING_CHANGE, false);
  return { key: 'rating', earlier, recent, lowerIsBetter: false, trend };
}

function metricsOf(e: PeriodTotals, r: PeriodTotals, platform: Platform | null): ProgressMetric[] {
  const moves = (p: PeriodTotals) => p.moves;
  const phase = (ph: GamePhase) =>
    rateMetric(
      ph,
      (p) => p.phaseErrors[ph],
      (p) => p.phaseMoves[ph],
      MIN_PHASE_MOVES,
      e,
      r,
    );
  return [
    ratingMetric(platform, e, r),
    rateMetric('blunders', (p) => p.blunders, moves, MIN_MOVES, e, r),
    rateMetric('errors', (p) => p.errors, moves, MIN_MOVES, e, r),
    phase('opening'),
    phase('middlegame'),
    phase('endgame'),
    ...MOTIF_GROUPS.map((g) => rateMetric(g, (p) => p.motifErrors[g], moves, MIN_MOVES, e, r)),
    troubleMetric(e, r),
  ];
}

const period = (p: PeriodTotals): ProgressPeriod => ({
  from: p.from,
  to: p.to,
  games: p.games,
  analyzedGames: p.analyzedGames,
});

/**
 * Стало ли лучше: последние `windowDays` дней против 4 недель до них. Контроли времени —
 * отдельно; где данных мало, значение null; где разница может быть случайной — «без изменений».
 */
export function analyzeProgress(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  now: number,
  windowDays = PROGRESS_WINDOW_DAYS,
): ProgressReport {
  const since = now - windowDays * DAY_MS;
  const baselineFrom = since - PROGRESS_BASELINE_DAYS * DAY_MS;
  const buckets = new Map<TimeClass, { earlier: PeriodTotals; recent: PeriodTotals }>();
  for (const game of games) {
    if (game.playedAt < baselineFrom) continue;
    const color = playerColor(game, accounts);
    if (!color) continue;
    const b = buckets.get(game.timeClass) ?? { earlier: emptyPeriod(), recent: emptyPeriod() };
    addToPeriod(game.playedAt >= since ? b.recent : b.earlier, game, color);
    buckets.set(game.timeClass, b);
  }
  const sections = [...buckets]
    .filter(([, b]) => b.earlier.games > 0 && b.recent.games > 0)
    .map(([timeClass, b]): ProgressSection => {
      const ratingPlatform = ratingPlatformOf(b.earlier, b.recent);
      return {
        timeClass,
        earlier: period(b.earlier),
        recent: period(b.recent),
        ratingPlatform,
        metrics: metricsOf(b.earlier, b.recent, ratingPlatform),
      };
    })
    .sort((a, b) => b.recent.games + b.earlier.games - (a.recent.games + a.earlier.games));
  return { since, sections };
}
