import type { Game, PlayerAccount } from '@chess-prep/engine';
import { fetchChessComGames } from './chesscom/fetch';
import { GameSourceError } from './errors';
import { fetchLichessGames } from './lichess/fetch';
import type { FetchGamesOptions } from './options';

export interface AccountError {
  account: PlayerAccount;
  message: string;
}

export interface PlayerGames {
  /** Партии со всех аккаунтов, от свежих к старым. */
  games: Game[];
  /** Аккаунты, которые не удалось скачать; остальные партии всё равно возвращаются. */
  errors: AccountError[];
}

export function fetchAccountGames(account: PlayerAccount, options: FetchGamesOptions) {
  return account.platform === 'lichess'
    ? fetchLichessGames(account.username, options)
    : fetchChessComGames(account.username, options);
}

/** Скачивает партии всех аккаунтов игрока параллельно (у разных платформ — разные лимиты). */
export async function fetchPlayerGames(
  accounts: readonly PlayerAccount[],
  options: FetchGamesOptions,
): Promise<PlayerGames> {
  const results = await Promise.allSettled(accounts.map((a) => fetchAccountGames(a, options)));
  const games: Game[] = [];
  const errors: AccountError[] = [];
  results.forEach((result, i) => {
    const account = accounts[i];
    if (!account) return;
    if (result.status === 'fulfilled') {
      games.push(...result.value);
    } else {
      const reason: unknown = result.reason;
      const message =
        reason instanceof GameSourceError
          ? reason.message
          : `Не удалось скачать партии с ${account.platform}`;
      errors.push({ account, message });
    }
  });
  games.sort((a, b) => b.playedAt - a.playedAt);
  return { games, errors };
}
