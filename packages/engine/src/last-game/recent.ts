import type { Color, Game, PlayerAccount } from '../game';
import { outcomeFor, playerColor, type Outcome } from '../player';

/** Сколько свежих партий предлагаем переключить в «Последней партии». */
export const RECENT_GAMES = 6;

/** Свежая партия в переключателе: против кого, каким цветом, чем кончилась. */
export interface RecentGame {
  gameId: string;
  playedAt: number;
  color: Color;
  opponent: string;
  outcome: Outcome;
  /** Разобрана движком (есть оценки). */
  analyzed: boolean;
}

/** Самые свежие партии игрока, от новых к старым. */
export function recentGames(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  max = RECENT_GAMES,
): RecentGame[] {
  const mine: RecentGame[] = [];
  for (const game of games) {
    const color = playerColor(game, accounts);
    if (!color || game.moves.length === 0) continue;
    mine.push({
      gameId: game.id,
      playedAt: game.playedAt,
      color,
      opponent: game[color === 'white' ? 'black' : 'white'].username,
      outcome: outcomeFor(game, color),
      analyzed: (game.evals?.length ?? 0) > 0,
    });
  }
  return mine.sort((a, b) => b.playedAt - a.playedAt).slice(0, max);
}
