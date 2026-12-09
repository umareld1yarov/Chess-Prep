import type { Attempt } from '@chess-prep/engine';
import type { Db } from './client';

const fail = (what: string, message: string) =>
  new Error(`Тренировка: не удалось ${what}: ${message}`);

/** Попытка вошедшего пользователя (клиент с его сессией, доступ режет RLS). */
export interface NewAttempt extends Attempt {
  positionId: string;
  /** Решалась в «Тренировке на сегодня». */
  daily: boolean;
}

export async function saveTrainingAttempt(db: Db, a: NewAttempt): Promise<void> {
  const { error } = await db.from('training_attempts').insert({
    position_id: a.positionId,
    correct: a.correct,
    themes: [...a.themes],
    day: a.day,
    daily: a.daily,
  });
  if (error) throw fail('сохранить попытку', error.message);
}

/** Попытки с дня `sinceDay` («ГГГГ-ММ-ДД») включительно — для серии и точности по темам. */
export async function getTrainingAttempts(db: Db, sinceDay: string): Promise<Attempt[]> {
  const { data, error } = await db
    .from('training_attempts')
    .select('day, correct, themes')
    .gte('day', sinceDay)
    // Самые свежие, если попыток вдруг больше предела; отдаём по порядку времени.
    .order('created_at', { ascending: false })
    .limit(5000);
  if (error) throw fail('загрузить попытки', error.message);
  return data.map((row) => ({ day: row.day, correct: row.correct, themes: row.themes })).reverse();
}
