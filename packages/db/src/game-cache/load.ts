import type { Game, PlayerAccount } from '@chess-prep/engine';
import type { Db } from '../client';
import { needsClockBackfill, planFetch, type FetchPlan } from './fetch-plan';
import { getFetchState, readGames, saveGames } from './store';

const BACKFILL_SAMPLE = 5;

export interface CachedGames {
  games: Game[];
  /** Ошибка площадки, если пришлось показать то, что уже лежало в кеше. */
  staleReason?: string;
}

export interface LoadCachedOptions {
  max: number;
  now: number;
  /** Скачать партии с площадки: все (since не задан) или только сыгранные начиная с since. */
  fetchFromPlatform: (since: number | undefined) => Promise<Game[]>;
}

/**
 * Партии игрока через общий кеш: свежий кеш — сразу из базы; иначе докачиваем только новые.
 * Если площадка недоступна, а в кеше что-то есть — отдаём кеш и причину.
 */
export async function loadCachedGames(
  db: Db,
  account: PlayerAccount,
  options: LoadCachedOptions,
): Promise<CachedGames> {
  // Оба запроса сразу: обычно кеш свежий, и партии уже прочитаны — один круг до базы.
  const [state, cachedGames] = await Promise.all([
    getFetchState(db, account),
    readGames(db, account, options.max),
  ]);
  let plan: FetchPlan = planFetch(state, options.now);
  // Раньше партии кешировались без часов: один раз перекачиваем целиком (оценки сохраняются).
  if (state && needsClockBackfill(cachedGames.slice(0, BACKFILL_SAMPLE))) {
    plan = { kind: 'fetch' };
  }
  if (plan.kind === 'cached') return { games: cachedGames };

  try {
    const fresh = await options.fetchFromPlatform(plan.since);
    await saveGames(db, account, fresh, state, options.now);
  } catch (err) {
    if (cachedGames.length === 0) throw err;
    const message = err instanceof Error ? err.message : 'площадка недоступна';
    return { games: cachedGames, staleReason: message };
  }
  return { games: await readGames(db, account, options.max) };
}
