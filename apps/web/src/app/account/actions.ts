'use server';

import { refresh } from 'next/cache';
import { saveMyAccounts } from '@chess-prep/db';
import { parseQuery } from '@/lib/load-report';
import { createUserClient } from '@/lib/supabase/server';

export interface SaveAccountsState {
  status: 'idle' | 'saved' | 'error';
  message?: string;
}

/** Сохраняет ники пользователя. Пустые поля — аккаунт на этой площадке убирается. */
export async function saveAccounts(
  _prev: SaveAccountsState,
  form: FormData,
): Promise<SaveAccountsState> {
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value : undefined;
  };
  const parsed = parseQuery({ lichess: field('lichess'), chesscom: field('chesscom') });
  if (parsed.kind === 'invalid') return { status: 'error', message: parsed.message };

  const db = await createUserClient();
  const { data } = (await db?.auth.getClaims()) ?? { data: null };
  if (!db || !data?.claims.sub) return { status: 'error', message: 'Войдите, чтобы сохранить.' };

  try {
    await saveMyAccounts(db, parsed.kind === 'ok' ? parsed.accounts : []);
  } catch (err) {
    console.error(err);
    return { status: 'error', message: 'Не удалось сохранить. Попробуйте ещё раз.' };
  }
  refresh();
  return { status: 'saved' };
}
