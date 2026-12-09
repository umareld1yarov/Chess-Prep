import { readCachedGames } from '@chess-prep/db';
import { usualTimeControl, type Game, type TimeClass } from '@chess-prep/engine';
import { getSavedAccounts } from '../auth';
import { getAdminDb } from '../supabase/server';

/** Сколько своих партий из кеша смотрим, чтобы понять обычный контроль. */
const OWN_GAMES = 100;

/**
 * Ваш обычный контроль в классе — по вашим партиям в кеше (без скачивания); null —
 * вы не вошли или партий в этом классе нет.
 */
export async function myUsualTimeControl(timeClass: TimeClass): Promise<string | null> {
  const accounts = await getSavedAccounts();
  const db = getAdminDb();
  if (!db || accounts.length === 0) return null;
  const games: Game[] = [];
  for (const account of accounts) {
    try {
      games.push(...(await readCachedGames(db, account, OWN_GAMES)));
    } catch (err) {
      console.error('Свои партии из кеша:', err);
    }
  }
  return usualTimeControl(games, timeClass);
}
