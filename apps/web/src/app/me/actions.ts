'use server';

import { z } from 'zod';
import { readCachedGame, readUnanalyzedGames, saveMissingGameEvals } from '@chess-prep/db';
import { checkEvals } from '@chess-prep/engine';
import type { QueuedGame } from '@/lib/analysis/game-analysis';
import { parseQuery } from '@/lib/load-report';
import { getAdminDb } from '@/lib/supabase/server';

type Query = { lichess?: string; chesscom?: string };

/** Две площадки по 100 последних партий — столько показывает отчёт. */
const QUEUE_LIMIT = 200;

/** Ники проверяются той же схемой, что и в адресной строке. */
function accountsOf(query: Query) {
  const parsed = parseQuery(query);
  return parsed.kind === 'ok' ? parsed.accounts : [];
}

/** Неразобранные партии игрока (свежие первыми) — их разберёт Stockfish в браузере. */
export async function analysisQueue(query: Query): Promise<QueuedGame[]> {
  const db = getAdminDb();
  const accounts = accountsOf(query);
  if (!db || accounts.length === 0) return [];
  const games = await readUnanalyzedGames(db, QUEUE_LIMIT, accounts);
  return games.map((g) => ({ platform: g.platform, id: g.id, moves: g.moves }));
}

const evalSchema = z.object({
  cp: z.number().int().min(-100_000).max(100_000).optional(),
  mate: z.number().int().min(-500).max(500).optional(),
  best: z.string().max(5).optional(),
  line: z.array(z.string().max(10)).max(10).optional(),
});

const resultSchema = z.object({
  platform: z.enum(['lichess', 'chesscom']),
  id: z.string().min(1).max(64),
  evals: z.array(evalSchema).max(1000),
});

/**
 * Оценки одной партии от браузера пользователя. Браузеру не верим на слово: схема, каждый ход
 * движка через chess.js, и запись только в партию без оценок.
 */
export async function saveAnalysis(input: unknown): Promise<{ saved: boolean }> {
  const parsed = resultSchema.safeParse(input);
  const db = getAdminDb();
  if (!parsed.success || !db) return { saved: false };
  const { platform, id, evals } = parsed.data;
  const game = await readCachedGame(db, platform, id);
  const checked = game && checkEvals(game, evals);
  if (!game || !checked) return { saved: false };
  return { saved: await saveMissingGameEvals(db, game, checked) };
}
