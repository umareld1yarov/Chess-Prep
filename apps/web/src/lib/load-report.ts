import { z } from 'zod';
import {
  analyzeBrilliant,
  analyzeMissedWins,
  analyzeMistakes,
  analyzeProgress,
  analyzeRepertoire,
  analyzeTilt,
  analyzeTime,
  lastGameReview,
  type LastGameReview,
  type BrilliantReport,
  type Game,
  type MissedWinsReport,
  type MistakeReport,
  type PlayerAccount,
  type TimeClass,
  type ProgressReport,
  type RepertoireReport,
  type TiltReport,
  type TimeReport,
  type WeekPoint,
  weeklyProgress,
} from '@chess-prep/engine';
import type { AccountError } from '@chess-prep/game-sources';
import { loadGames } from './games';
import type { Perspective } from './perspective';

const username = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{2,30}$/, 'Ник может содержать латиницу, цифры, «_» и «-»')
  .optional()
  .or(z.literal('').transform(() => undefined));

const searchSchema = z.object({ lichess: username, chesscom: username });

export interface ReportQuery {
  lichess?: string;
  chesscom?: string;
}

export type ParsedQuery =
  | { kind: 'empty' }
  | { kind: 'invalid'; message: string; query: ReportQuery }
  | { kind: 'ok'; accounts: PlayerAccount[]; query: ReportQuery };

export type QueryParams = Record<string, string | string[] | undefined>;

/**
 * Разбирает ?lichess=…&chesscom=… из адресной строки.
 * `prefix` — для нескольких игроков на одной странице: ?me_lichess=…&lichess=….
 */
export function parseQuery(params: QueryParams, prefix = ''): ParsedQuery {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const raw = {
    lichess: first(params[`${prefix}lichess`]),
    chesscom: first(params[`${prefix}chesscom`]),
  };
  const query: ReportQuery = {
    ...(raw.lichess && { lichess: raw.lichess }),
    ...(raw.chesscom && { chesscom: raw.chesscom }),
  };
  if (!query.lichess && !query.chesscom) return { kind: 'empty' };

  const parsed = searchSchema.safeParse(raw);
  if (!parsed.success) {
    return { kind: 'invalid', message: parsed.error.issues[0]?.message ?? 'Неверный ник', query };
  }
  const accounts: PlayerAccount[] = [];
  if (parsed.data.lichess) accounts.push({ platform: 'lichess', username: parsed.data.lichess });
  if (parsed.data.chesscom) accounts.push({ platform: 'chesscom', username: parsed.data.chesscom });
  return { kind: 'ok', accounts, query };
}

/** Аккаунты → поля формы (для сохранённых аккаунтов пользователя). */
export function accountsToQuery(accounts: readonly PlayerAccount[]): ReportQuery {
  const find = (p: PlayerAccount['platform']) => accounts.find((a) => a.platform === p)?.username;
  const lichess = find('lichess');
  const chesscom = find('chesscom');
  return { ...(lichess && { lichess }), ...(chesscom && { chesscom }) };
}

export interface LoadedReport {
  report: RepertoireReport;
  tilt: TiltReport;
  mistakes: MistakeReport;
  /** Блестящие ходы (жертвы) и упущенные жертвы. */
  brilliant: BrilliantReport;
  /** Выигранные позиции, не доведённые до победы. */
  missedWins: MissedWinsReport;
  progress: ProgressReport;
  time: TimeReport;
  /** Главный контроль: тот, где больше всего разобранных партий (как в «главной ошибке»). */
  mainTimeClass: TimeClass | null;
  /** Прогресс главного контроля по неделям — для графиков. */
  weekly: { timeClass: TimeClass | null; weeks: WeekPoint[] };
  /** Все скачанные партии (без выбора периода) — для тренировки на сегодня. */
  games: Game[];
  /** Самая свежая партия с ключевыми моментами — только в своей игре. */
  lastGame: LastGameReview | null;
  errors: AccountError[];
}

/**
 * Скачивает партии игрока и строит отчёт: про соперника или про свою игру.
 * `limit` — только последние N партий (выбор периода в «Моей игре»).
 */
export async function loadReport(
  accounts: PlayerAccount[],
  perspective: Perspective,
  limit?: number,
): Promise<LoadedReport> {
  const loaded = await loadGames(accounts, AbortSignal.timeout(50_000));
  const games = limit
    ? [...loaded.games].sort((a, b) => b.playedAt - a.playedAt).slice(0, limit)
    : loaded.games;
  const now = Date.now();
  // В своей игре важны и собственные неудачные ходы, у соперника — только то, куда его можно направить.
  const weaknessChoices = perspective === 'self' ? 'all' : 'opponent';
  // Прогресс сравнивает свои окна по датам (неделя против 4 недель до) — выбор «последние N
  // партий» на него не влияет, иначе база сравнения сжимается, когда играешь много.
  const progress = analyzeProgress(loaded.games, accounts, now);
  const mistakes = analyzeMistakes(games, accounts, now);
  const mainTimeClass =
    mistakes.sections.find((s) => !s.insufficientData)?.timeClass ??
    progress.sections[0]?.timeClass ??
    null;
  // Для графиков — тот же контроль, если есть с чем сравнивать, иначе самый частый.
  const timeClass = progress.sections.some((s) => s.timeClass === mainTimeClass)
    ? mainTimeClass
    : (progress.sections[0]?.timeClass ?? null);
  return {
    report: analyzeRepertoire(games, accounts, { now, weaknessChoices }),
    tilt: analyzeTilt(games, accounts, now),
    mistakes,
    brilliant: analyzeBrilliant(games, accounts),
    missedWins: analyzeMissedWins(games, accounts),
    progress,
    time: analyzeTime(games, accounts),
    mainTimeClass,
    weekly: {
      timeClass,
      weeks: timeClass ? weeklyProgress(loaded.games, accounts, timeClass, now) : [],
    },
    games: loaded.games,
    lastGame: perspective === 'self' ? lastGameReview(loaded.games, accounts) : null,
    errors: loaded.errors,
  };
}
