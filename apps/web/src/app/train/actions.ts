'use server';

import { z } from 'zod';
import { getTrainingCard, saveTrainingAttempt, saveTrainingCard } from '@chess-prep/db';
import { reviewCard } from '@chess-prep/engine';
import { createUserClient } from '@/lib/supabase/server';
import { TRAINING_FOCUSES } from '@/lib/training-focus';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Местная дата игрока: не дальше суток от серверного времени (часовые пояса −12…+14). */
const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => Math.abs(Date.parse(`${d}T12:00:00Z`) - Date.now()) <= 1.6 * DAY_MS);

const answerSchema = z.object({
  positionId: z.string().regex(/^(lichess|chesscom):[A-Za-z0-9_-]{1,40}:\d{1,4}$/),
  correct: z.boolean(),
  themes: z.array(z.enum(TRAINING_FOCUSES)).max(16).default([]),
  day: daySchema.optional(),
  daily: z.boolean().default(false),
});

/**
 * Записывает ответ в интервальное повторение и в историю попыток (итог дня, серия,
 * точность по темам). Гостю не сохраняется — его история живёт в браузере.
 */
export async function recordAnswer(input: z.input<typeof answerSchema>) {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { saved: false };
  const db = await createUserClient();
  const { data } = (await db?.auth.getClaims()) ?? { data: null };
  if (!db || !data?.claims.sub) return { saved: false };
  try {
    const { positionId, correct, themes, day, daily } = parsed.data;
    const card = await getTrainingCard(db, positionId);
    await Promise.all([
      saveTrainingCard(db, positionId, reviewCard(card, correct, Date.now())),
      day && saveTrainingAttempt(db, { positionId, correct, themes, day, daily }),
    ]);
    return { saved: true };
  } catch (err) {
    console.error(err);
    return { saved: false };
  }
}
