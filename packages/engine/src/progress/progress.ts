import type { Game, PlayerAccount, TimeClass } from '../game';
import type { GamePhase } from '../mistakes/phase';
import { playerColor } from '../player';
import { MOTIF_GROUPS, type MotifGroup } from '../mistakes/motif-group';
import { addToPeriod, emptyPeriod, type PeriodTotals } from './period';

/** «Свежий» период — последние 7 дней (неделя плана); сравниваем с тем, что было до. */
export const PROGRESS_WINDOW_DAYS = 7;
/** Разобранных партий в каждом периоде, чтобы сравнивать ошибки. */
export const PROGRESS_MIN_ANALYZED = 8;
/** Партий в каждом периоде, чтобы сравнивать результат. */
export const PROGRESS_MIN_GAMES = 10;
/** Ходов в фазе за период, чтобы считать долю ошибок в ней. */
const MIN_PHASE_MOVES = 30;

export type ProgressKey = 'blunders' | 'errors' | GamePhase | MotifGroup | 'timeTrouble' | 'score';
export type Trend = 'better' | 'worse' | 'same';

export interface ProgressMetric {
  key: ProgressKey;
  /**
   * blunders/errors и темы ошибок (hanging, tactics, mate) — за партию, фазы — ошибок на 100 ходов,
   * timeTrouble — доля партий с цейтнотом 0..1, score — очки 0..1.
   */
  earlier: number | null;
  recent: number | null;
  lowerIsBetter: boolean;
  /** null — данных мало хотя бы в одном периоде. */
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
  metrics: ProgressMetric[];
}

export interface ProgressReport {
  /** Граница периодов: партии с этого момента — «свежие». */
  since: number;
  sections: ProgressSection[];
}

/** Изменение меньше этого — «без изменений»: шум, а не прогресс. */
const MIN_CHANGE: Record<ProgressKey, number> = {
  blunders: 0.2,
  errors: 0.3,
  opening: 0.5,
  middlegame: 0.5,
  endgame: 0.5,
  hanging: 0.15,
  tactics: 0.15,
  mate: 0.1,
  timeTrouble: 0.1,
  score: 0.05,
};
const MIN_RELATIVE = 0.15;

function trendOf(key: ProgressKey, earlier: number, recent: number, lowerIsBetter: boolean): Trend {
  const delta = recent - earlier;
  const threshold =
    key === 'score' ? MIN_CHANGE.score : Math.max(MIN_CHANGE[key], MIN_RELATIVE * earlier);
  if (Math.abs(delta) < threshold) return 'same';
  return delta < 0 === lowerIsBetter ? 'better' : 'worse';
}

function metric(
  key: ProgressKey,
  value: (p: PeriodTotals) => number | null,
  earlier: PeriodTotals,
  recent: PeriodTotals,
): ProgressMetric {
  const lowerIsBetter = key !== 'score';
  const e = value(earlier);
  const r = value(recent);
  return {
    key,
    earlier: e,
    recent: r,
    lowerIsBetter,
    trend: e === null || r === null ? null : trendOf(key, e, r, lowerIsBetter),
  };
}

function metricsOf(earlier: PeriodTotals, recent: PeriodTotals): ProgressMetric[] {
  const enough = (p: PeriodTotals) => p.analyzedGames >= PROGRESS_MIN_ANALYZED;
  const perGame = (n: (p: PeriodTotals) => number) => (p: PeriodTotals) =>
    enough(p) ? n(p) / p.analyzedGames : null;
  const phaseRate = (ph: GamePhase) => (p: PeriodTotals) =>
    enough(p) && p.phaseMoves[ph] >= MIN_PHASE_MOVES
      ? (100 * p.phaseErrors[ph]) / p.phaseMoves[ph]
      : null;
  const score = (p: PeriodTotals) => (p.games >= PROGRESS_MIN_GAMES ? p.points / p.games : null);
  const trouble = (p: PeriodTotals) =>
    p.clockGames >= PROGRESS_MIN_GAMES ? p.troubleGames / p.clockGames : null;
  return [
    metric(
      'blunders',
      perGame((p) => p.blunders),
      earlier,
      recent,
    ),
    metric(
      'errors',
      perGame((p) => p.errors),
      earlier,
      recent,
    ),
    metric('opening', phaseRate('opening'), earlier, recent),
    metric('middlegame', phaseRate('middlegame'), earlier, recent),
    metric('endgame', phaseRate('endgame'), earlier, recent),
    ...MOTIF_GROUPS.map((g) =>
      metric(
        g,
        perGame((p) => p.motifErrors[g]),
        earlier,
        recent,
      ),
    ),
    metric('timeTrouble', trouble, earlier, recent),
    metric('score', score, earlier, recent),
  ];
}

const period = (p: PeriodTotals): ProgressPeriod => ({
  from: p.from,
  to: p.to,
  games: p.games,
  analyzedGames: p.analyzedGames,
});

/**
 * Стало ли лучше: те же показатели за последние `windowDays` дней и за время до них.
 * Контроли времени — отдельно; где данных мало, значение null и вывода нет.
 */
export function analyzeProgress(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  now: number,
  windowDays = PROGRESS_WINDOW_DAYS,
): ProgressReport {
  const since = now - windowDays * 24 * 60 * 60 * 1000;
  const buckets = new Map<TimeClass, { earlier: PeriodTotals; recent: PeriodTotals }>();
  for (const game of games) {
    const color = playerColor(game, accounts);
    if (!color) continue;
    const b = buckets.get(game.timeClass) ?? { earlier: emptyPeriod(), recent: emptyPeriod() };
    addToPeriod(game.playedAt >= since ? b.recent : b.earlier, game, color);
    buckets.set(game.timeClass, b);
  }
  const sections = [...buckets]
    .filter(([, b]) => b.earlier.games > 0 && b.recent.games > 0)
    .map(([timeClass, b]) => ({
      timeClass,
      earlier: period(b.earlier),
      recent: period(b.recent),
      metrics: metricsOf(b.earlier, b.recent),
    }))
    .sort((a, b) => b.recent.games + b.earlier.games - (a.recent.games + a.earlier.games));
  return { since, sections };
}
