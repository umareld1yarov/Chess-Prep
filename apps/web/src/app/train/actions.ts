'use server';

import { z } from 'zod';
import { getTrainingCard, saveTrainingCard } from '@chess-prep/db';
import { reviewCard } from '@chess-prep/engine';
import { createUserClient } from '@/lib/supabase/server';

const answerSchema = z.object({
  positionId: z.string().regex(/^(lichess|chesscom):[A-Za-z0-9_-]{1,40}:\d{1,4}$/),
  correct: z.boolean(),
});

/**
 * Записывает ответ в интервальное повторение. Гостю прогресс не сохраняется —
 * тренироваться можно, но позиции не вернутся в нужный день.
 */
export async function recordAnswer(input: { positionId: string; correct: boolean }) {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { saved: false };
  const db = await createUserClient();
  const { data } = (await db?.auth.getClaims()) ?? { data: null };
  if (!db || !data?.claims.sub) return { saved: false };
  try {
    const { positionId, correct } = parsed.data;
    const card = await getTrainingCard(db, positionId);
    await saveTrainingCard(db, positionId, reviewCard(card, correct, Date.now()));
    return { saved: true };
  } catch (err) {
    console.error(err);
    return { saved: false };
  }
}
