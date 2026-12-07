import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import type { PlayerAccount } from '@chess-prep/engine';

/** Сколько неразобранных партий берёт один запуск (≈2–3 с на партию). */
const BATCH = 60;

/**
 * Разбор партий Stockfish'ем с сайта работает только при локальной разработке: запускает
 * тот же воркер (`apps/worker`), что и `pnpm --filter @chess-prep/worker evaluate`.
 * На хостинге вроде Vercel процессы не живут — там нужен отдельный сервер воркера.
 */
export const localAnalysisAvailable = () => process.env.NODE_ENV === 'development';

/** Запущенные разборы по ключу аккаунтов: второй запуск на те же ники не нужен. */
// На globalThis: в разработке модуль перезагружается при правках, а процессы живут дальше.
const store = globalThis as { chessPrepAnalyses?: Map<string, { startedAt: number }> };
const running = (store.chessPrepAnalyses ??= new Map());

const keyOf = (accounts: readonly PlayerAccount[]) =>
  accounts
    .map((a) => `${a.platform}:${a.username.toLowerCase()}`)
    .sort()
    .join(' ');

export function isAnalysisRunning(accounts: readonly PlayerAccount[]): boolean {
  return running.has(keyOf(accounts));
}

/** Запускает воркер в фоне; ники уже проверены регуляркой [A-Za-z0-9_-]. */
export function startLocalAnalysis(accounts: readonly PlayerAccount[]): boolean {
  if (!localAnalysisAvailable() || accounts.length === 0) return false;
  const key = keyOf(accounts);
  if (running.has(key)) return true;

  // Next.js в разработке запускается из apps/web; воркер лежит рядом.
  const workerDir = resolve(process.cwd(), '..', 'worker');
  const tsx = resolve(
    dirname(createRequire(resolve(workerDir, 'package.json')).resolve('tsx/package.json')),
    'dist',
    'cli.mjs',
  );
  const child = spawn(
    process.execPath,
    [tsx, 'src/evaluate-cli.ts', ...key.split(' '), '--limit', String(BATCH)],
    { cwd: workerDir, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
  );
  running.set(key, { startedAt: Date.now() });
  child.stdout.on('data', (d: Buffer) => process.stdout.write(`[разбор] ${d.toString()}`));
  child.stderr.on('data', (d: Buffer) => process.stderr.write(`[разбор] ${d.toString()}`));
  const done = () => running.delete(key);
  child.on('exit', done);
  child.on('error', (err) => {
    console.error('Не удалось запустить разбор:', err);
    done();
  });
  return true;
}
