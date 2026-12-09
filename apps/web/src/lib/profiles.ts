import type { PlayerAccount } from '@chess-prep/engine';
import { fetchPlayerProfile, GameSourceError, type PlayerProfile } from '@chess-prep/game-sources';

export type ProfileResult =
  { account: PlayerAccount; profile: PlayerProfile } | { account: PlayerAccount; error: string };

/** Профили и рейтинги всех аккаунтов игрока; ошибка одного не мешает остальным. */
export async function loadProfiles(accounts: readonly PlayerAccount[]): Promise<ProfileResult[]> {
  const userAgent = process.env.CHESSCOM_USER_AGENT;
  return Promise.all(
    accounts.map(async (account): Promise<ProfileResult> => {
      try {
        const profile = await fetchPlayerProfile(account, {
          signal: AbortSignal.timeout(10_000),
          ...(userAgent && { userAgent }),
        });
        return { account, profile };
      } catch (err) {
        const error =
          err instanceof GameSourceError
            ? err.message
            : 'Не удалось загрузить профиль — попробуйте обновить страницу.';
        return { account, error };
      }
    }),
  );
}
