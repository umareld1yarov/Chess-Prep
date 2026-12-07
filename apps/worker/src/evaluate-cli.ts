/**
 * Разбор партий Stockfish'ем: берёт из общего кеша партии без оценок (свежие первыми),
 * считает оценки и записывает их обратно — после этого «Моя игра» и «Соперник» видят ошибки.
 *
 *   pnpm --filter @chess-prep/worker evaluate [lichess:<ник> chesscom:<ник>] [--limit 20]
 *        [--threads 4] [--watch]
 *
 * Без ников — все партии в очереди. --watch — не завершаться, проверять очередь каждые 30 с.
 * Ключи Supabase берутся из apps/web/.env.local (или из переменных окружения).
 */
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createAdminClient, readUnanalyzedGames, saveGameEvals, type Db } from '@chess-prep/db';
import type { Game } from '@chess-prep/engine';
import { analyzeGame } from './analysis/analyze-game';
import { cachedEvaluator, type EvalStats } from './analysis/cached-evaluator';
import { flagValue, parseAccount, positional } from './cli-args';
import { startEngine } from './stockfish/start-engine';

const WATCH_INTERVAL_MS = 30_000;

function loadEnv() {
  try {
    process.loadEnvFile(fileURLToPath(new URL('../../web/.env.local', import.meta.url)));
  } catch {
    // Файла нет — используем переменные окружения как есть.
  }
}

/** Разбирает очередь партий параллельно: по процессу Stockfish на поток. */
async function runBatch(db: Db, games: Game[], threads: number): Promise<void> {
  const queue = [...games];
  const stats: EvalStats = { cached: 0, computed: 0 };
  const startedAt = Date.now();
  const worker = async () => {
    const engine = await startEngine();
    try {
      const evaluate = cachedEvaluator(db, engine, stats);
      for (let game = queue.shift(); game; game = queue.shift()) {
        const t = Date.now();
        try {
          await engine.newGame();
          const evals = await analyzeGame(game, evaluate);
          await saveGameEvals(db, game, evals);
          const who = `${game.white.username} — ${game.black.username}`;
          console.log(`✓ ${game.url}  ${who}, ${evals.length} пол., ${Date.now() - t} мс`);
        } catch (err) {
          // Одна неудачная партия не останавливает остальные; она останется в очереди.
          console.error(`✗ ${game.url}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    } finally {
      engine.quit();
    }
  };
  await Promise.all(Array.from({ length: Math.min(threads, games.length) }, worker));
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(
    `Партий: ${games.length} за ${seconds} с. Позиций: посчитано ${stats.computed}, ` +
      `из кеша ${stats.cached}.`,
  );
}

async function main() {
  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SECRET_KEY');
  const db = createAdminClient(url, key);

  const args = process.argv.slice(2);
  const accounts = positional(args, ['--limit', '--threads']).map(parseAccount);
  const limit = Number(flagValue(args, '--limit') ?? 20);
  const threads = Number(flagValue(args, '--threads') ?? Math.max(1, availableParallelism() / 4));
  const watch = args.includes('--watch');

  for (;;) {
    const games = await readUnanalyzedGames(db, limit, accounts);
    if (games.length > 0) await runBatch(db, games, threads);
    else if (!watch) console.log('Очередь пуста: все партии уже разобраны.');
    if (!watch) return;
    if (games.length === 0) await new Promise((r) => setTimeout(r, WATCH_INTERVAL_MS));
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
