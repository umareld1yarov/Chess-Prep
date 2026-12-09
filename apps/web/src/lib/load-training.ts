import {
  analyzeMistakes,
  analyzeProgress,
  buildDailySession,
  buildSession,
  habitGroup,
  trainingPositions,
  type Attempt,
  type DailySession,
  type PlayerAccount,
  type ProgressSection,
  type TrainingPosition,
  type TrainingSession,
} from '@chess-prep/engine';
import type { AccountError } from '@chess-prep/game-sources';
import { loadGames } from './games';
import { countByFocus, matchesFocus, positionGame, type TrainingFocus } from './training-focus';
import { loadUserTraining } from './user-training';

export interface LoadedTraining {
  session: TrainingSession;
  /** Тренировка на сегодня — когда не выбраны ни тема, ни дебют, ни «все позиции». */
  daily: DailySession | null;
  /** Прогресс основного контроля — для «Тренировка работает?» в итоге дня (только на сегодня). */
  effectSection?: ProgressSection;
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
 * `game` — все ошибки одной партии по ходу партии, без расписания повторов.
 */
export async function loadTraining(
  accounts: PlayerAccount[],
  focus?: TrainingFocus,
  opening?: string,
  daily = false,
  game?: string,
): Promise<LoadedTraining> {
  const [{ games, errors }, user] = await Promise.all([
    loadGames(accounts, AbortSignal.timeout(50_000)),
    loadUserTraining(),
  ]);
  const now = Date.now();
  // Дебют сужает всё, включая счётчики тем; тема — только саму сессию.
  const all = trainingPositions(games, accounts).filter((p) => !opening || p.opening === opening);
  const positions = all.filter((p) => matchesFocus(p, focus));
  const mistakes = daily ? analyzeMistakes(games, accounts, now) : null;
  const mainTimeClass = mistakes?.sections.find((s) => !s.insufficientData)?.timeClass;
  const progress = daily ? analyzeProgress(games, accounts, now) : null;
  const effectSection =
    progress?.sections.find((s) => s.timeClass === mainTimeClass) ?? progress?.sections[0];
  return {
    session: game
      ? gameSession(all.filter((p) => positionGame(p) === game))
      : buildSession(positions, user.cards, now),
    daily: mistakes ? buildDailySession(all, user.cards, now, habitGroup(mistakes)) : null,
    ...(effectSection && { effectSection }),
    counts: countByFocus(all),
    totalGames: games.length,
    analyzedGames: games.filter((g) => g.evals && g.evals.length > 0).length,
    signedIn: user.signedIn,
    attempts: user.attempts,
    errors,
  };
}

/** Ошибки одной партии по порядку ходов — решаем сразу, а не по расписанию. */
function gameSession(positions: TrainingPosition[]): TrainingSession {
  const items = [...positions].sort((a, b) => a.moveNumber - b.moveNumber);
  return { items, due: 0, fresh: items.length, total: items.length, learned: 0, nextDueAt: null };
}
