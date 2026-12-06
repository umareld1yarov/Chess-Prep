import { addGame, emptyStats, type OutcomeStats } from './stats';
import type { ScoredGame } from './scored-game';

export interface OpeningVariation {
  name: string;
  games: number;
}

export interface OpeningStat {
  /** Семейство дебюта, например "Sicilian Defense". */
  name: string;
  /** Коды ECO, встретившиеся в партиях этого семейства (по убыванию частоты). */
  ecoCodes: string[];
  /** Самые частые варианты внутри семейства. */
  variations: OpeningVariation[];
  /** Доля партий с учётом свежести, 0..1. */
  share: number;
  stats: OutcomeStats;
}

export const UNKNOWN_OPENING = 'Неизвестный дебют';
const MAX_VARIATIONS = 3;

interface Group {
  stats: OutcomeStats;
  eco: Map<string, number>;
  variations: Map<string, number>;
}

const byCount = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1]);

function bump(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

/**
 * Группирует партии по семейству дебюта. Дебют определяет движок по позициям,
 * поэтому партии с Lichess и Chess.com называются одинаково.
 */
export function groupOpenings(games: readonly ScoredGame[]): OpeningStat[] {
  const groups = new Map<string, Group>();
  let totalWeight = 0;

  for (const { game, outcome, weight, opening } of games) {
    const name = opening?.family ?? UNKNOWN_OPENING;
    let group = groups.get(name);
    if (!group) {
      group = { stats: emptyStats(), eco: new Map(), variations: new Map() };
      groups.set(name, group);
    }
    addGame(group.stats, game, outcome, weight);
    if (opening) {
      bump(group.eco, opening.eco);
      if (opening.variation) bump(group.variations, opening.variation);
    }
    totalWeight += weight;
  }

  return [...groups.entries()]
    .map(([name, { stats, eco, variations }]) => ({
      name,
      ecoCodes: byCount(eco).map(([code]) => code),
      variations: byCount(variations)
        .slice(0, MAX_VARIATIONS)
        .map(([variation, count]) => ({ name: variation, games: count })),
      share: totalWeight > 0 ? stats.weight / totalWeight : 0,
      stats,
    }))
    .sort((a, b) => b.share - a.share || b.stats.games - a.stats.games);
}
