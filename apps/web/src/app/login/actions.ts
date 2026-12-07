'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createUserClient } from '@/lib/supabase/server';

export interface LoginState {
  status: 'idle' | 'sent' | 'error';
  message?: string;
  email?: string;
}

const emailSchema = z.string().trim().toLowerCase().email('Проверьте адрес почты');

/** Отправляет письмо со ссылкой для входа. Пароля нет: новый пользователь создаётся сам. */
export async function sendLoginLink(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(form.get('email'));
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Неверная почта' };
  }
  const db = await createUserClient();
  if (!db) return { status: 'error', message: 'Вход временно недоступен.' };

  const h = await headers();
  const origin = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`;
  const { error } = await db.auth.signInWithOtp({
    email: parsed.data,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/me` },
  });
  if (error) {
    const limited = error.status === 429 || /rate limit/i.test(error.message);
    return {
      status: 'error',
      email: parsed.data,
      message: limited
        ? 'Слишком много писем подряд. Подождите немного и попробуйте снова.'
        : 'Не удалось отправить письмо. Попробуйте ещё раз.',
    };
  }
  return { status: 'sent', email: parsed.data };
}

export async function logout(): Promise<void> {
  const db = await createUserClient();
  await db?.auth.signOut();
  redirect('/');
}
