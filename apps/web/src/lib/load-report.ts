import { z } from 'zod';
import {
  analyzeRepertoire,
  analyzeTilt,
  type PlayerAccount,
  type RepertoireReport,
  type TiltReport,
} from '@chess-prep/engine';
import { fetchPlayerGames, type AccountError } from '@chess-prep/game-sources';
import type { Perspective } from './perspective';

/** Сколько последних партий берём с каждой платформы. */
export const GAMES_PER_PLATFORM = 100;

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

/** Разбирает ?lichess=…&chesscom=… из адресной строки. */
export function parseQuery(params: Record<string, string | string[] | undefined>): ParsedQuery {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const raw = { lichess: first(params.lichess), chesscom: first(params.chesscom) };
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

export interface LoadedReport {
  report: RepertoireReport;
  tilt: TiltReport;
  errors: AccountError[];
}

/** Скачивает партии игрока и строит отчёт: про соперника или про свою игру. */
export async function loadReport(
  accounts: PlayerAccount[],
  perspective: Perspective,
): Promise<LoadedReport> {
  const userAgent = process.env.CHESSCOM_USER_AGENT;
  const { games, errors } = await fetchPlayerGames(accounts, {
    max: GAMES_PER_PLATFORM,
    signal: AbortSignal.timeout(50_000),
    ...(userAgent && { userAgent }),
  });
  const now = Date.now();
  // В своей игре важны и собственные неудачные ходы, у соперника — только то, куда его можно направить.
  const weaknessChoices = perspective === 'self' ? 'all' : 'opponent';
  return {
    report: analyzeRepertoire(games, accounts, { now, weaknessChoices }),
    tilt: analyzeTilt(games, accounts, now),
    errors,
  };
}
