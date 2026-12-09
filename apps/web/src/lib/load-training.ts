import {
  analyzeMistakes,
  buildDailySession,
  buildSession,
  habitGroup,
  trainingPositions,
  type Attempt,
  type DailySession,
  type PlayerAccount,
  type TrainingSession,
} from '@chess-prep/engine';
import type { AccountError } from '@chess-prep/game-sources';
import { loadGames } from './games';
import { countByFocus, matchesFocus, type TrainingFocus } from './training-focus';
import { loadUserTraining } from './user-training';

export interface LoadedTraining {
  session: TrainingSession;
  /** Тренировка на сегодня — когда не выбраны ни тема, ни дебют, ни «все позиции». */
  daily: DailySession | null;
  /** Позиций в каждой теме — для переключателя (без учёта выбранной темы). */
  counts: ReturnType<typeof countByFocus>;
  /** Партий всего и разобранных движком: позиции берутся только из разобранных. */
  totalGames: number;
  analyzedGames: number;
  signedIn: boolean;
  /** История попыток вошедшего; null — гость. */
  attempts: Attempt[] | null;
  errors: AccountError[];
}

/**
 * Сессия тренировки: позиции из своих ошибок, что пора повторить, и новые.
 * `daily` — собрать тренировку на сегодня (повторы, привычка, проверка, свежие партии).
 */
export async function loadTraining(
  accounts: PlayerAccount[],
  focus?: TrainingFocus,
  opening?: string,
  daily = false,
): Promise<LoadedTraining> {
  const [{ games, errors }, user] = await Promise.all([
    loadGames(accounts, AbortSignal.timeout(50_000)),
    loadUserTraining(),
  ]);
  const now = Date.now();
  // Дебют сужает всё, включая счётчики тем; тема — только саму сессию.
  const all = trainingPositions(games, accounts).filter((p) => !opening || p.opening === opening);
  const positions = all.filter((p) => matchesFocus(p, focus));
  return {
    session: buildSession(positions, user.cards, now),
    daily: daily
      ? buildDailySession(all, user.cards, now, habitGroup(analyzeMistakes(games, accounts, now)))
      : null,
    counts: countByFocus(all),
    totalGames: games.length,
    analyzedGames: games.filter((g) => g.evals && g.evals.length > 0).length,
    signedIn: user.signedIn,
    attempts: user.attempts,
    errors,
  };
}
