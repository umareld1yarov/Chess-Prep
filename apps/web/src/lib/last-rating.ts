import { playerColor, type Game, type PlayerAccount } from '@chess-prep/engine';
import { DEFAULT_RATING } from './drill';

/** Рейтинг игрока в самой свежей партии — бот примерно такой же силы. */
export function lastRating(games: readonly Game[], accounts: readonly PlayerAccount[]): number {
  const latest = [...games].sort((a, b) => b.playedAt - a.playedAt);
  for (const g of latest) {
    const color = playerColor(g, accounts);
    const rating = color ? g[color].rating : undefined;
    if (rating) return rating;
  }
  return DEFAULT_RATING;
}
