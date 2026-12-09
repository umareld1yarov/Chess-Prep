import type { PlayerAccount } from '@chess-prep/engine';
import { fetchChessComProfile } from './chesscom';
import { fetchLichessProfile } from './lichess';
import type { PlayerProfile } from './types';

export interface ProfileOptions {
  signal?: AbortSignal;
  /** Подменяется в тестах. */
  fetchFn?: typeof fetch;
  /** Chess.com просит указывать контакт в User-Agent. */
  userAgent?: string;
}

/** Профиль и рейтинги игрока на площадке аккаунта. */
export function fetchPlayerProfile(
  account: PlayerAccount,
  options: ProfileOptions = {},
): Promise<PlayerProfile> {
  return account.platform === 'lichess'
    ? fetchLichessProfile(account.username, options)
    : fetchChessComProfile(account.username, options);
}
