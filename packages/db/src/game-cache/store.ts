import type { Game, Platform, PlayerAccount } from '@chess-prep/engine';
import type { Db } from '../client';
import type { Json } from '../database.types';
import type { FetchState } from './fetch-plan';
import { cachedGameSchema } from './game-schema';

const key = (account: PlayerAccount) => ({
  platform: account.platform,
  username: account.username.toLowerCase(),
});

const fail = (what: string, message: string) =>
  new Error(`Кеш партий: не удалось ${what}: ${message}`);

/** Когда и до какой партии игрок уже скачан; null — ещё не скачивали. */
export async function getFetchState(db: Db, account: PlayerAccount): Promise<FetchState | null> {
  const { platform, username } = key(account);
  const { data, error } = await db
    .from('game_fetches')
    .select('fetched_at, newest_played_at')
    .eq('platform', platform)
    .eq('username', username)
    .maybeSingle();
  if (error) throw fail('прочитать состояние', error.message);
  if (!data) return null;
  return {
    fetchedAt: Date.parse(data.fetched_at),
    newestPlayedAt: data.newest_played_at ? Date.parse(data.newest_played_at) : null,
  };
}

/** Последние `max` партий игрока из кеша, от свежих к старым. */
export async function readGames(db: Db, account: PlayerAccount, max: number): Promise<Game[]> {
  const { platform, username } = key(account);
  // Ник проверен регуляркой [A-Za-z0-9_-], поэтому безопасен внутри фильтра or().
  const { data, error } = await db
    .from('games')
    .select('data')
    .eq('platform', platform)
    .or(`white.eq.${username},black.eq.${username}`)
    .order('played_at', { ascending: false })
    .limit(max);
  if (error) throw fail('прочитать партии', error.message);
  return data.flatMap((row) => {
    const parsed = cachedGameSchema.safeParse(row.data);
    return parsed.success ? [parsed.data] : [];
  });
}

const evalsSchema = cachedGameSchema.shape.evals;

/** Оценки нашего воркера живут в кеше партии: при повторной выгрузке их нельзя затереть. */
async function keepEvals(db: Db, platform: Platform, games: readonly Game[]): Promise<Game[]> {
  const ids = games.filter((g) => !g.evals).map((g) => g.id);
  if (ids.length === 0) return [...games];
  const { data, error } = await db
    .from('games')
    .select('id, evals:data->evals')
    .eq('platform', platform)
    .in('id', ids)
    .not('data->evals', 'is', null);
  if (error) throw fail('прочитать оценки', error.message);
  const saved = new Map(
    data.flatMap((row) => {
      const evals = evalsSchema.safeParse(row.evals);
      return evals.success && evals.data ? [[row.id, evals.data] as const] : [];
    }),
  );
  return games.map((g) => {
    const evals = saved.get(g.id);
    return evals && !g.evals ? { ...g, evals } : g;
  });
}

/** Сохраняет скачанные партии и отмечает, что игрок скачан в `fetchedAt`. */
export async function saveGames(
  db: Db,
  account: PlayerAccount,
  games: readonly Game[],
  previous: FetchState | null,
  fetchedAt: number,
): Promise<void> {
  if (games.length > 0) {
    const kept = await keepEvals(db, account.platform, games);
    const { error } = await db.from('games').upsert(
      kept.map((g) => ({
        platform: g.platform,
        id: g.id,
        played_at: new Date(g.playedAt).toISOString(),
        white: g.white.username.toLowerCase(),
        black: g.black.username.toLowerCase(),
        data: g as unknown as NonNullable<Json>,
      })),
      { onConflict: 'platform,id' },
    );
    if (error) throw fail('сохранить партии', error.message);
  }

  const newest = Math.max(previous?.newestPlayedAt ?? -Infinity, ...games.map((g) => g.playedAt));
  const { error } = await db.from('game_fetches').upsert(
    {
      ...key(account),
      fetched_at: new Date(fetchedAt).toISOString(),
      newest_played_at: Number.isFinite(newest) ? new Date(newest).toISOString() : null,
    },
    { onConflict: 'platform,username' },
  );
  if (error) throw fail('сохранить состояние', error.message);
}
