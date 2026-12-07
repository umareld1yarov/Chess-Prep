import type { PlayerAccount } from '@chess-prep/engine';
import { getMyAccounts } from '@chess-prep/db';
import { createUserClient } from './supabase/server';

export interface CurrentUser {
  id: string;
  email: string | null;
}

/** Вошедший пользователь (подпись сессии проверяется по ключам Supabase); null — гость. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const db = await createUserClient();
  if (!db) return null;
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === 'string' ? claims.email : null };
}

/** Сохранённые аккаунты вошедшего пользователя; гостю и при ошибке — пусто. */
export async function getSavedAccounts(): Promise<PlayerAccount[]> {
  const db = await createUserClient();
  if (!db) return [];
  const { data } = await db.auth.getClaims();
  if (!data?.claims.sub) return [];
  try {
    return await getMyAccounts(db);
  } catch (err) {
    console.error(err);
    return [];
  }
}
