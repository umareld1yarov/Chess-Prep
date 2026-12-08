import type { TimeClass } from '../game';
import { MAX_EXAMPLES, type GameRef } from '../stats';
import type { TimeProblem, TimeReport, TroubleErrors } from '../time/time-trouble';

/** Задача недели про часы: самая заметная проблема со временем в основном контроле. */
export interface TimeTask {
  kind: 'time';
  timeClass: TimeClass;
  problem: TimeProblem;
  games: number;
  troubleGames: number;
  losses: number;
  lostOnTime: number;
  errors: TroubleErrors | null;
  /** Доля стартового времени на первые ходы: игрок и соперники. */
  opening: { you: number; opponents: number } | null;
  examples: GameRef[];
}

/** Контроли отсортированы по числу партий: берём первый с проблемой, проблему — самую важную. */
export function timeTask(report: TimeReport): TimeTask | null {
  const s = report.sections.find((x) => x.problems.length > 0);
  const problem = s?.problems[0];
  if (!s || !problem) return null;
  const seen = new Set<string>();
  const examples = s.examples
    .filter((e) => !seen.has(e.gameId) && seen.add(e.gameId))
    .map((e) => ({ id: e.gameId, url: e.url, playedAt: e.playedAt }))
    .slice(0, MAX_EXAMPLES);
  return {
    kind: 'time',
    timeClass: s.timeClass,
    problem,
    games: s.games,
    troubleGames: s.troubleGames,
    losses: s.losses,
    lostOnTime: s.lostOnTime,
    errors: s.errors,
    opening: s.opening,
    examples,
  };
}
