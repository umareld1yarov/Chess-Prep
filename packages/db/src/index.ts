/**
 * Доступ к Supabase (PostgreSQL, Auth): аккаунты пользователей и общий кеш партий.
 * Миграции схемы — в packages/db/migrations.
 */
export { createAdminClient, type Db } from './client';
export type { Database } from './database.types';
export { getMyAccounts, saveMyAccounts } from './accounts';
export { loadCachedGames, type CachedGames, type LoadCachedOptions } from './game-cache/load';
export { CACHE_FRESH_MS } from './game-cache/fetch-plan';
