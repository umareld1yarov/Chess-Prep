'use server';

import { parseQuery } from '@/lib/load-report';
import { isAnalysisRunning, startLocalAnalysis } from '@/lib/local-analysis';

type Query = { lichess?: string; chesscom?: string };

/** Ники проверяются той же схемой, что и в адресной строке. */
function accountsOf(query: Query) {
  const parsed = parseQuery(query);
  return parsed.kind === 'ok' ? parsed.accounts : [];
}

/** «Обновить разбор»: запускает Stockfish по неразобранным партиям (только локально). */
export async function startAnalysis(query: Query): Promise<{ started: boolean }> {
  return { started: startLocalAnalysis(accountsOf(query)) };
}

export async function analysisStatus(query: Query): Promise<{ running: boolean }> {
  return { running: isAnalysisRunning(accountsOf(query)) };
}
