import type { Game, PlayerAccount } from '@chess-prep/engine';
import { loadCachedGames, type Db } from '@chess-prep/db';
import {
  fetchAccountGames,
  fetchPlayerGames,
  GameSourceError,
  type AccountError,
  type FetchGamesOptions,
  type PlayerGames,
} from '@chess-prep/game-sources';
import { getAdminDb } from './supabase/server';

/** Сколько последних партий берём с каждой платформы. */
export const GAMES_PER_PLATFORM = 100;

const PLATFORM_LABEL = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

function fetchOptions(signal: AbortSignal, since?: number): FetchGamesOptions {
  const userAgent = process.env.CHESSCOM_USER_AGENT;
  return {
    max: GAMES_PER_PLATFORM,
    signal,
    ...(userAgent && { userAgent }),
    ...(since !== undefined && { since }),
  };
}

/** Партии одного аккаунта через кеш; если сломалась сама база — напрямую с площадки. */
async function loadAccount(
  db: Db,
  account: PlayerAccount,
  signal: AbortSignal,
): Promise<{ games: Game[]; warning?: string }> {
  const fromPlatform = (since?: number) => fetchAccountGames(account, fetchOptions(signal, since));
  try {
    const cached = await loadCachedGames(db, account, {
      max: GAMES_PER_PLATFORM,
      now: Date.now(),
      fetchFromPlatform: fromPlatform,
    });
    return cached.staleReason
      ? { games: cached.games, warning: `${cached.staleReason}. Показаны сохранённые партии.` }
      : { games: cached.games };
  } catch (err) {
    if (err instanceof GameSourceError || signal.aborted) throw err;
    console.error('Кеш партий недоступен, качаем напрямую:', err);
    return { games: await fromPlatform() };
  }
}

/**
 * Последние партии всех аккаунтов игрока. С секретным ключом Supabase — через общий кеш
 * (повторный отчёт за секунды, докачиваются только новые партии), без него — как раньше.
 */
export async function loadGames(
  accounts: PlayerAccount[],
  signal: AbortSignal,
): Promise<PlayerGames> {
  const db = getAdminDb();
  if (!db) return fetchPlayerGames(accounts, fetchOptions(signal));

  const results = await Promise.allSettled(accounts.map((a) => loadAccount(db, a, signal)));
  const games: Game[] = [];
  const errors: AccountError[] = [];
  results.forEach((result, i) => {
    const account = accounts[i];
    if (!account) return;
    if (result.status === 'fulfilled') {
      games.push(...result.value.games);
      if (result.value.warning) errors.push({ account, message: result.value.warning });
    } else {
      const reason: unknown = result.reason;
      const message =
        reason instanceof GameSourceError
          ? reason.message
          : `Не удалось скачать партии с ${PLATFORM_LABEL[account.platform]}`;
      errors.push({ account, message });
    }
  });
  games.sort((a, b) => b.playedAt - a.playedAt);
  return { games, errors };
}
