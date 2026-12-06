import type { Game } from './game';
import type { Outcome } from './player';

/** Ссылка на партию-доказательство. */
export interface GameRef {
  id: string;
  url: string;
  playedAt: number;
}

export interface OutcomeStats {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Сумма весов свежести партий. */
  weight: number;
  /** Очки игрока, 0..1: (победы + ½ ничьих) / партии. */
  score: number;
  lastPlayedAt: number;
  /** Самые свежие партии (до MAX_EXAMPLES). */
  examples: GameRef[];
}

export const MAX_EXAMPLES = 3;

export function emptyStats(): OutcomeStats {
  return {
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    weight: 0,
    score: 0,
    lastPlayedAt: 0,
    examples: [],
  };
}

/** Добавляет партию в статистику (мутирует `stats`, используется при построении). */
export function addGame(stats: OutcomeStats, game: Game, outcome: Outcome, weight: number): void {
  stats.games += 1;
  if (outcome === 'win') stats.wins += 1;
  else if (outcome === 'draw') stats.draws += 1;
  else stats.losses += 1;
  stats.weight += weight;
  stats.score = (stats.wins + stats.draws / 2) / stats.games;
  stats.lastPlayedAt = Math.max(stats.lastPlayedAt, game.playedAt);
  stats.examples.push({ id: game.id, url: game.url, playedAt: game.playedAt });
  stats.examples.sort((a, b) => b.playedAt - a.playedAt);
  stats.examples.length = Math.min(stats.examples.length, MAX_EXAMPLES);
}
