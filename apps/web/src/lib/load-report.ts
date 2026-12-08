import { z } from 'zod';
import {
  analyzeMistakes,
  analyzeProgress,
  analyzeRepertoire,
  analyzeTilt,
  analyzeTime,
  type MistakeReport,
  type PlayerAccount,
  type ProgressReport,
  type RepertoireReport,
  type TiltReport,
  type TimeReport,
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
  progress: ProgressReport;
  time: TimeReport;
  errors: AccountError[];
}

/** Скачивает партии игрока и строит отчёт: про соперника или про свою игру. */
export async function loadReport(
  accounts: PlayerAccount[],
  perspective: Perspective,
): Promise<LoadedReport> {
  const { games, errors } = await loadGames(accounts, AbortSignal.timeout(50_000));
  const now = Date.now();
  // В своей игре важны и собственные неудачные ходы, у соперника — только то, куда его можно направить.
  const weaknessChoices = perspective === 'self' ? 'all' : 'opponent';
  return {
    report: analyzeRepertoire(games, accounts, { now, weaknessChoices }),
    tilt: analyzeTilt(games, accounts, now),
    mistakes: analyzeMistakes(games, accounts, now),
    progress: analyzeProgress(games, accounts, now),
    time: analyzeTime(games, accounts),
    errors,
  };
}
