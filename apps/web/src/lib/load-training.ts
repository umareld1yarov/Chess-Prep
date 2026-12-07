import {
  buildSession,
  trainingPositions,
  type CardState,
  type PlayerAccount,
  type TrainingSession,
} from '@chess-prep/engine';
import { getTrainingCards } from '@chess-prep/db';
import type { AccountError } from '@chess-prep/game-sources';
import { loadGames } from './games';
import { createUserClient } from './supabase/server';
import { countByFocus, matchesFocus, type TrainingFocus } from './training-focus';

export interface LoadedTraining {
  session: TrainingSession;
  /** Позиций в каждой теме — для переключателя (без учёта выбранной темы). */
  counts: ReturnType<typeof countByFocus>;
  /** Партий всего и разобранных движком: позиции берутся только из разобранных. */
  totalGames: number;
  analyzedGames: number;
  signedIn: boolean;
  errors: AccountError[];
}

/** Прогресс повторения вошедшего пользователя; гостю — пусто. */
async function loadCards(): Promise<{ cards: Map<string, CardState>; signedIn: boolean }> {
  const db = await createUserClient();
  const { data } = (await db?.auth.getClaims()) ?? { data: null };
  if (!db || !data?.claims.sub) return { cards: new Map(), signedIn: false };
  try {
    return { cards: await getTrainingCards(db), signedIn: true };
  } catch (err) {
    console.error(err);
    return { cards: new Map(), signedIn: true };
  }
}

/** Сессия тренировки: позиции из своих ошибок, что пора повторить, и новые. */
export async function loadTraining(
  accounts: PlayerAccount[],
  focus?: TrainingFocus,
  opening?: string,
): Promise<LoadedTraining> {
  const [{ games, errors }, { cards, signedIn }] = await Promise.all([
    loadGames(accounts, AbortSignal.timeout(50_000)),
    loadCards(),
  ]);
  // Дебют сужает всё, включая счётчики тем; тема — только саму сессию.
  const all = trainingPositions(games, accounts).filter((p) => !opening || p.opening === opening);
  const positions = all.filter((p) => matchesFocus(p, focus));
  return {
    session: buildSession(positions, cards, Date.now()),
    counts: countByFocus(all),
    totalGames: games.length,
    analyzedGames: games.filter((g) => g.evals && g.evals.length > 0).length,
    signedIn,
    errors,
  };
}
