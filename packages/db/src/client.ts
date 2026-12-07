import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type Db = SupabaseClient<Database>;

/**
 * Серверный клиент с секретным ключом: обходит RLS, нужен для общего кеша партий.
 * Только на сервере — ключ никогда не должен попасть в браузер.
 */
export function createAdminClient(url: string, secretKey: string): Db {
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
