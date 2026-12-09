import type { Platform, TimeClass } from '@chess-prep/engine';
import type { Db } from './client';

/** Цель по рейтингу: дойти с `startRating` до `target` в контроле `timeClass` на площадке. */
export interface RatingGoal {
  platform: Platform;
  timeClass: TimeClass;
  target: number;
  startRating: number;
  /** Когда поставлена, мс с эпохи Unix. */
  createdAt: number;
}

const PLATFORMS: readonly string[] = ['lichess', 'chesscom'];
const TIME_CLASSES: readonly string[] = ['bullet', 'blitz', 'rapid', 'classical', 'correspondence'];

const fail = (what: string, message: string) =>
  new Error(`Цель по рейтингу: не удалось ${what}: ${message}`);

/** Цель вошедшего пользователя; null — не поставлена. Клиент с его сессией, доступ режет RLS. */
export async function getMyRatingGoal(db: Db): Promise<RatingGoal | null> {
  const { data, error } = await db
    .from('rating_goals')
    .select('platform, time_class, target, start_rating, created_at')
    .maybeSingle();
  if (error) throw fail('загрузить', error.message);
  if (!data || !PLATFORMS.includes(data.platform) || !TIME_CLASSES.includes(data.time_class)) {
    return null;
  }
  return {
    platform: data.platform as Platform,
    timeClass: data.time_class as TimeClass,
    target: data.target,
    startRating: data.start_rating,
    createdAt: Date.parse(data.created_at),
  };
}

/** Ставит новую цель вместо прежней: отсчёт пути начинается заново. */
export async function saveMyRatingGoal(db: Db, goal: Omit<RatingGoal, 'createdAt'>): Promise<void> {
  const { error } = await db.from('rating_goals').upsert(
    {
      platform: goal.platform,
      time_class: goal.timeClass,
      target: goal.target,
      start_rating: goal.startRating,
      created_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (error) throw fail('сохранить', error.message);
}

export async function deleteMyRatingGoal(db: Db): Promise<void> {
  const { error } = await db.from('rating_goals').delete().not('user_id', 'is', null);
  if (error) throw fail('удалить', error.message);
}
