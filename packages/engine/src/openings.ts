import { findMistakes } from './mistakes/find-mistakes';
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
  /** Ошибки и зевки игрока в фазе дебюта (по партиям, разобранным движком). */
  openingErrors: {
    analyzedGames: number;
    errors: number;
    /** В среднем за партию; null — разобранных партий меньше OPENING_ERRORS_MIN_GAMES. */
    perGame: number | null;
  };
}

export const UNKNOWN_OPENING = 'Неизвестный дебют';
/** Разобранных партий в дебюте, чтобы говорить об ошибках в нём. */
export const OPENING_ERRORS_MIN_GAMES = 3;
const MAX_VARIATIONS = 3;

interface Group {
  stats: OutcomeStats;
  eco: Map<string, number>;
  variations: Map<string, number>;
  analyzed: number;
  errors: number;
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

  for (const { game, color, outcome, weight, opening } of games) {
    const name = opening?.family ?? UNKNOWN_OPENING;
    let group = groups.get(name);
    if (!group) {
      group = {
        stats: emptyStats(),
        eco: new Map(),
        variations: new Map(),
        analyzed: 0,
        errors: 0,
      };
      groups.set(name, group);
    }
    addGame(group.stats, game, outcome, weight);
    if (opening) {
      bump(group.eco, opening.eco);
      if (opening.variation) bump(group.variations, opening.variation);
    }
    const found = findMistakes(game, color);
    if (found) {
      group.analyzed += 1;
      group.errors += found.mistakes.filter(
        (m) => m.phase === 'opening' && m.kind !== 'inaccuracy',
      ).length;
    }
    totalWeight += weight;
  }

  return [...groups.entries()]
    .map(([name, { stats, eco, variations, analyzed, errors }]) => ({
      name,
      ecoCodes: byCount(eco).map(([code]) => code),
      variations: byCount(variations)
        .slice(0, MAX_VARIATIONS)
        .map(([variation, count]) => ({ name: variation, games: count })),
      share: totalWeight > 0 ? stats.weight / totalWeight : 0,
      stats,
      openingErrors: {
        analyzedGames: analyzed,
        errors,
        perGame: analyzed >= OPENING_ERRORS_MIN_GAMES ? errors / analyzed : null,
      },
    }))
    .sort((a, b) => b.share - a.share || b.stats.games - a.stats.games);
}
