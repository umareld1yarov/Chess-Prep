import { openingFamily, openingFamilyKey } from './opening-name';
import { addGame, emptyStats, type OutcomeStats } from './stats';
import type { ScoredGame } from './scored-game';

export interface OpeningStat {
  /** Семейство дебюта, например "Sicilian Defense". */
  name: string;
  /** Коды ECO, встретившиеся в партиях этого семейства (по убыванию частоты). */
  ecoCodes: string[];
  /** Доля партий с учётом свежести, 0..1. */
  share: number;
  stats: OutcomeStats;
}

const UNKNOWN_OPENING = 'Неизвестный дебют';

interface Group {
  label: string;
  stats: OutcomeStats;
  eco: Map<string, number>;
}

/** Имя с апострофами и дефисами ("King's Indian", "Caro-Kann") точнее, чем имя из слага. */
function isBetterLabel(candidate: string, current: string): boolean {
  const punctuation = (s: string) => (s.match(/['’-]/g) ?? []).length;
  return punctuation(candidate) > punctuation(current);
}

/**
 * Группирует партии по семейству дебюта. Названия Lichess и Chess.com приводятся к общему виду,
 * поэтому партии с двух платформ складываются в одну строку.
 */
export function groupOpenings(games: readonly ScoredGame[]): OpeningStat[] {
  const groups = new Map<string, Group>();
  let totalWeight = 0;

  for (const { game, outcome, weight } of games) {
    const label = game.opening?.name ? openingFamily(game.opening.name) : UNKNOWN_OPENING;
    const key = openingFamilyKey(label);
    let group = groups.get(key);
    if (!group) {
      group = { label, stats: emptyStats(), eco: new Map() };
      groups.set(key, group);
    } else if (isBetterLabel(label, group.label)) {
      group.label = label;
    }
    addGame(group.stats, game, outcome, weight);
    const eco = game.opening?.eco;
    if (eco) group.eco.set(eco, (group.eco.get(eco) ?? 0) + 1);
    totalWeight += weight;
  }

  return [...groups.values()]
    .map(({ label, stats, eco }) => ({
      name: label,
      ecoCodes: [...eco.entries()].sort((a, b) => b[1] - a[1]).map(([code]) => code),
      share: totalWeight > 0 ? stats.weight / totalWeight : 0,
      stats,
    }))
    .sort((a, b) => b.share - a.share || b.stats.games - a.stats.games);
}
