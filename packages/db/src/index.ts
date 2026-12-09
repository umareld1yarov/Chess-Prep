/**
 * Доступ к Supabase (PostgreSQL, Auth): аккаунты пользователей и общий кеш партий.
 * Миграции схемы — в packages/db/migrations.
 */
export { createAdminClient, type Db } from './client';
export type { Database } from './database.types';
export { getMyAccounts, saveMyAccounts } from './accounts';
export {
  deleteMyRatingGoal,
  getMyRatingGoal,
  saveMyRatingGoal,
  type RatingGoal,
} from './rating-goal';
export { getTrainingCard, getTrainingCards, saveTrainingCard } from './training';
export { getTrainingAttempts, saveTrainingAttempt, type NewAttempt } from './training-attempts';
export { loadCachedGames, type CachedGames, type LoadCachedOptions } from './game-cache/load';
export { readGames as readCachedGames } from './game-cache/store';
export { CACHE_FRESH_MS } from './game-cache/fetch-plan';
export {
  readCachedGame,
  readPositionEvals,
  readUnanalyzedGames,
  saveGameEvals,
  saveMissingGameEvals,
  savePositionEvals,
  type StoredEval,
} from './evals/store';
