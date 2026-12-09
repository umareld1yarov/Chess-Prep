import type { Color, Game, PlayerAccount } from './game';
import { outcomeFor, playerColor, type Outcome } from './player';
import { classifyOpening, type ClassifiedOpening } from './opening-book/classify';
import { replayGame } from './replay';
import { recencyWeight } from './recency';

/** Партия игрока с уже вычисленными цветом, результатом и весом свежести. */
export interface ScoredGame {
  game: Game;
  color: Color;
  outcome: Outcome;
  weight: number;
  /** Дебют, определённый движком по ходам (не по названию от платформы). */
  opening: ClassifiedOpening | null;
}

/** Оставляет только партии игрока и снабжает их цветом, результатом и весом. */
export function scoreGames(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  now: number,
  halfLifeDays?: number,
): ScoredGame[] {
  const result: ScoredGame[] = [];
  for (const game of games) {
    const color = playerColor(game, accounts);
    if (!color) continue;
    result.push({
      game,
      color,
      outcome: outcomeFor(game, color),
      weight: recencyWeight(game.playedAt, now, halfLifeDays),
      opening: classifyOpening(game.moves, () => replayGame(game)),
    });
  }
  return result;
}
