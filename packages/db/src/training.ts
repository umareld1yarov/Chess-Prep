import type { CardState } from '@chess-prep/engine';
import type { Db } from './client';

const fail = (what: string, message: string) =>
  new Error(`Тренировка: не удалось ${what}: ${message}`);

type Row = {
  position_id: string;
  reps: number;
  interval_days: number;
  due_at: string;
  lapses: number;
};

const toState = (row: Row): CardState => ({
  reps: row.reps,
  intervalDays: row.interval_days,
  dueAt: Date.parse(row.due_at),
  lapses: row.lapses,
});

/** Все карточки вошедшего пользователя (клиент с его сессией, доступ режет RLS). */
export async function getTrainingCards(db: Db): Promise<Map<string, CardState>> {
  const { data, error } = await db
    .from('training_cards')
    .select('position_id, reps, interval_days, due_at, lapses');
  if (error) throw fail('загрузить прогресс', error.message);
  return new Map(data.map((row) => [row.position_id, toState(row)]));
}

/** Одна карточка; null — позицию ещё не решали. */
export async function getTrainingCard(db: Db, positionId: string): Promise<CardState | null> {
  const { data, error } = await db
    .from('training_cards')
    .select('position_id, reps, interval_days, due_at, lapses')
    .eq('position_id', positionId)
    .maybeSingle();
  if (error) throw fail('загрузить карточку', error.message);
  return data ? toState(data) : null;
}

export async function saveTrainingCard(db: Db, positionId: string, card: CardState): Promise<void> {
  const { error } = await db.from('training_cards').upsert(
    {
      position_id: positionId,
      reps: card.reps,
      interval_days: card.intervalDays,
      due_at: new Date(card.dueAt).toISOString(),
      lapses: card.lapses,
      reviewed_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,position_id' },
  );
  if (error) throw fail('сохранить прогресс', error.message);
}
