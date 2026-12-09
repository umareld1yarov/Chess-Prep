import { getTrainingAttempts, getTrainingCards } from '@chess-prep/db';
import { addDays, type Attempt, type CardState } from '@chess-prep/engine';
import { createUserClient } from './supabase/server';

/** Сколько дней истории попыток грузим: серия, итог дня и «было → стало» за 8 недель. */
export const HISTORY_DAYS = 70;

export interface UserTraining {
  cards: Map<string, CardState>;
  signedIn: boolean;
  /** История попыток вошедшего; null — гость (его история в браузере). */
  attempts: Attempt[] | null;
}

/** Прогресс повторения и история попыток вошедшего пользователя; гостю — пусто. */
export async function loadUserTraining(): Promise<UserTraining> {
  const db = await createUserClient();
  const { data } = (await db?.auth.getClaims()) ?? { data: null };
  if (!db || !data?.claims.sub) return { cards: new Map(), signedIn: false, attempts: null };
  const since = addDays(new Date().toISOString().slice(0, 10), -HISTORY_DAYS);
  const [cards, attempts] = await Promise.allSettled([
    getTrainingCards(db),
    getTrainingAttempts(db, since),
  ]);
  if (cards.status === 'rejected') console.error(cards.reason);
  if (attempts.status === 'rejected') console.error(attempts.reason);
  return {
    cards: cards.status === 'fulfilled' ? cards.value : new Map(),
    signedIn: true,
    attempts: attempts.status === 'fulfilled' ? attempts.value : [],
  };
}
