import type { RepertoireReport } from '@chess-prep/engine';

/** Меньше партий в дебюте — разница с обычным результатом случайна. */
export const OPENING_MIN_GAMES = 5;

export interface OpeningRow {
  name: string;
  games: number;
  points: number;
}

/**
 * Дебюты всех контролей и обоих цветов вместе: партии и очки по названию семейства,
 * самые частые первыми (от `OPENING_MIN_GAMES` партий); baseline — обычный результат.
 */
export function mergeOpenings(
  report: RepertoireReport,
  max = Infinity,
): { rows: OpeningRow[]; baseline: number | null } {
  const by = new Map<string, OpeningRow>();
  let games = 0;
  let points = 0;
  for (const s of report.sections) {
    for (const o of s.openings) {
      const p = o.stats.wins + o.stats.draws / 2;
      games += o.stats.games;
      points += p;
      const row = by.get(o.name) ?? { name: o.name, games: 0, points: 0 };
      row.games += o.stats.games;
      row.points += p;
      by.set(o.name, row);
    }
  }
  const rows = [...by.values()]
    .filter((r) => r.games >= OPENING_MIN_GAMES)
    .sort((a, b) => b.games - a.games)
    .slice(0, max);
  return { rows, baseline: games > 0 ? points / games : null };
}
