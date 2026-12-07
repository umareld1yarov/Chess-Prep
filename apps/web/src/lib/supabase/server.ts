// Только для сервера: SUPABASE_SECRET_KEY без префикса NEXT_PUBLIC_ в браузер не попадает.
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createAdminClient, type Database, type Db } from '@chess-prep/db';
import { supabasePublicEnv } from './env';

/** Клиент с сессией текущего пользователя (из cookies). null — Supabase не настроен. */
export async function createUserClient(): Promise<Db | null> {
  const env = supabasePublicEnv();
  if (!env) return null;
  const cookieStore = await cookies();
  return createServerClient<Database>(env.url, env.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Вызов из серверного компонента: cookies обновит proxy.
        }
      },
    },
  });
}

/** Клиент с секретным ключом для общего кеша партий. null — ключ не задан, работаем без кеша. */
export function getAdminDb(): Db | null {
  const env = supabasePublicEnv();
  const secret = process.env.SUPABASE_SECRET_KEY;
  return env && secret ? createAdminClient(env.url, secret) : null;
}
