import type { Platform, PlayerAccount } from '@chess-prep/engine';
import type { Db } from './client';

const PLATFORMS: readonly Platform[] = ['lichess', 'chesscom'];
const isPlatform = (p: string): p is Platform => (PLATFORMS as readonly string[]).includes(p);

/** Аккаунты вошедшего пользователя («это я»). Клиент — с сессией пользователя, доступ режет RLS. */
export async function getMyAccounts(db: Db): Promise<PlayerAccount[]> {
  const { data, error } = await db.from('player_accounts').select('platform, username');
  if (error) throw new Error(`Не удалось загрузить аккаунты: ${error.message}`);
  return data.flatMap((row) =>
    isPlatform(row.platform) ? [{ platform: row.platform, username: row.username }] : [],
  );
}

/** Заменяет аккаунты пользователя: указанные площадки сохраняются, остальные удаляются. */
export async function saveMyAccounts(db: Db, accounts: readonly PlayerAccount[]): Promise<void> {
  const keep = accounts.map((a) => a.platform);
  const remove = PLATFORMS.filter((p) => !keep.includes(p));
  if (remove.length > 0) {
    const { error } = await db.from('player_accounts').delete().in('platform', remove);
    if (error) throw new Error(`Не удалось сохранить аккаунты: ${error.message}`);
  }
  if (accounts.length > 0) {
    const { error } = await db.from('player_accounts').upsert(
      accounts.map((a) => ({ platform: a.platform, username: a.username })),
      { onConflict: 'user_id,platform' },
    );
    if (error) throw new Error(`Не удалось сохранить аккаунты: ${error.message}`);
  }
}
