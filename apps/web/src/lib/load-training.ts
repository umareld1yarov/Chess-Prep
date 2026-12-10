import {
  analyzeMistakes,
  analyzeProgress,
  buildDailySession,
  buildSession,
  giftStats,
  habitGroup,
  missesGifts,
  recentPositions,
  trainingPositions,
  type Attempt,
  type DailySession,
  type Game,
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
  /** ?game=…: партии нет среди скачанных, она ещё не разобрана или разобрана. */
  gameState?: 'missing' | 'unanalyzed' | 'analyzed';
}

/**
 * Сессия тренировки: позиции из своих ошибок, что пора повторить, и новые.
 * `daily` — собрать тренировку на сегодня (повторы, привычка, проверка, свежие партии).
 * `only.game` — все ошибки одной партии по ходу партии, `only.week` — все ошибки последних
 * 7 дней по партиям; обе без расписания повторов.
 */
export async function loadTraining(
  accounts: PlayerAccount[],
  focus?: TrainingFocus,
  opening?: string,
  daily = false,
  only: { game?: string; week?: boolean; habits?: boolean } = {},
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
    session: only.game
      ? listSession(all.filter((p) => positionGame(p) === only.game).sort(byMove))
      : only.week
        ? listSession(recentPositions(all, now))
        : only.habits
          ? listSession(all.filter((p) => p.habit))
          : buildSession(positions, user.cards, now),
    daily: mistakes
      ? buildDailySession(all, user.cards, now, habitGroup(mistakes), {
          gifts: missesGifts(giftStats(games, accounts)),
        })
      : null,
    ...(effectSection && { effectSection }),
    counts: countByFocus(all),
    totalGames: games.length,
    analyzedGames: games.filter((g) => g.evals && g.evals.length > 0).length,
    signedIn: user.signedIn,
    attempts: user.attempts,
    errors,
    ...(only.game && { gameState: gameState(games, only.game) }),
  };
}

function gameState(games: readonly Game[], id: string): LoadedTraining['gameState'] {
  const game = games.find((g) => g.id === id);
  if (!game) return 'missing';
  return game.evals && game.evals.length > 0 ? 'analyzed' : 'unanalyzed';
}

const byMove = (a: TrainingPosition, b: TrainingPosition) => a.moveNumber - b.moveNumber;

/** Готовый список позиций (партия, неделя) — решаем сразу, а не по расписанию. */
function listSession(items: TrainingPosition[]): TrainingSession {
  return { items, due: 0, fresh: items.length, total: items.length, learned: 0, nextDueAt: null };
}
