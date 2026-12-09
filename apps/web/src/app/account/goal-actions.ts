'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { deleteMyRatingGoal, getMyAccounts, saveMyRatingGoal } from '@chess-prep/db';
import { currentRating } from '@/lib/rating-goal';
import { loadProfiles } from '@/lib/profiles';
import { createUserClient } from '@/lib/supabase/server';

export interface GoalState {
  status: 'idle' | 'saved' | 'error';
  message?: string;
}

const goalSchema = z.object({
  // «chesscom:rapid» — площадка и контроль одним полем.
  track: z.string().regex(/^(lichess|chesscom):(bullet|blitz|rapid|classical|correspondence)$/),
  target: z.coerce.number().int().min(100).max(3500),
});

async function userDb() {
  const db = await createUserClient();
  const { data } = (await db?.auth.getClaims()) ?? { data: null };
  return db && data?.claims.sub ? db : null;
}

/**
 * Ставит цель. Стартовый рейтинг берём с площадки на сервере, а не из формы:
 * от него считается пройденный путь.
 */
export async function saveGoal(_prev: GoalState, form: FormData): Promise<GoalState> {
  const parsed = goalSchema.safeParse({ track: form.get('track'), target: form.get('target') });
  if (!parsed.success) return { status: 'error', message: 'Укажите цель числом от 100 до 3500.' };
  const db = await userDb();
  if (!db) return { status: 'error', message: 'Войдите, чтобы поставить цель.' };

  const [platform, timeClass] = parsed.data.track.split(':') as [
    'lichess' | 'chesscom',
    'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence',
  ];
  try {
    const account = (await getMyAccounts(db)).find((a) => a.platform === platform);
    if (!account) return { status: 'error', message: 'Сначала сохраните ник на этой площадке.' };
    const profiles = (await loadProfiles([account])).flatMap((r) =>
      'profile' in r ? [r.profile] : [],
    );
    const current = currentRating(profiles, platform, timeClass);
    if (current === undefined) {
      return { status: 'error', message: 'Не удалось узнать рейтинг — попробуйте ещё раз.' };
    }
    if (parsed.data.target <= current) {
      return { status: 'error', message: `Цель должна быть выше текущего рейтинга (${current}).` };
    }
    await saveMyRatingGoal(db, {
      platform,
      timeClass,
      target: parsed.data.target,
      startRating: current,
    });
  } catch (err) {
    console.error(err);
    return { status: 'error', message: 'Не удалось сохранить. Попробуйте ещё раз.' };
  }
  refresh();
  return { status: 'saved' };
}

export async function removeGoal(): Promise<void> {
  const db = await userDb();
  if (!db) return;
  await deleteMyRatingGoal(db);
  refresh();
}
