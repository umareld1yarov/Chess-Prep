import {
  analyzeGame,
  positionKey,
  type EngineEval,
  type Evaluate,
  type MoveEval,
  type Platform,
} from '@chess-prep/engine';
import { BrowserEngine } from './browser-engine';
import type { EngineLine } from './uci-info';

/** Партия в очереди разбора: для движка нужны только ходы. */
export interface QueuedGame {
  platform: Platform;
  id: string;
  moves: string[];
}

/** Глубины в браузере ниже, чем у нативного воркера (10 → 16): WASM-сборка медленнее. */
export const BROWSER_DEPTHS = { shallow: 10, deep: 14 } as const;
/** Сколько полуходов главной линии храним (как воркер). */
const MAX_PV = 10;

/** Сколько движков запускать: половина ядер, не больше четырёх, на телефоне — один-два. */
export function analysisThreads(): number {
  const cores = typeof navigator === 'undefined' ? 2 : navigator.hardwareConcurrency || 2;
  return Math.max(1, Math.min(4, Math.floor(cores / 2)));
}

const toEval = (line: EngineLine): EngineEval => ({
  ...(line.mate !== undefined ? { mate: line.mate } : { cp: line.cp ?? 0 }),
  ...(line.uci[0] && { best: line.uci[0], pv: line.uci.slice(0, MAX_PV) }),
});

class Aborted extends Error {}

/** Оценщик для `analyzeGame` поверх движка в браузере; при отмене бросает `Aborted`. */
function browserEvaluator(engine: BrowserEngine, signal: AbortSignal): Evaluate {
  const aborted = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(new Aborted()), { once: true });
  });
  aborted.catch(() => undefined);
  return async (fens, depth) => {
    const result = new Map<string, EngineEval>();
    for (const fen of fens) {
      const key = positionKey(fen);
      if (result.has(key)) continue;
      if (signal.aborted) throw new Aborted();
      const line = await Promise.race([engine.evaluate(fen, depth), aborted]);
      if (line) result.set(key, toEval(line));
    }
    return result;
  };
}

export interface BrowserAnalysisOptions {
  threads: number;
  signal: AbortSignal;
  /** Сохранение оценок партии; ошибка сохранения не останавливает разбор. */
  save: (game: QueuedGame, evals: MoveEval[]) => Promise<void>;
  /** После каждой партии: сколько готово. */
  onGame: (done: number) => void;
}

/**
 * Разбирает очередь партий Stockfish'ем прямо у пользователя: несколько Web Worker'ов,
 * каждый берёт следующую партию. Отмена (`signal`) выключает движки.
 */
export async function analyzeInBrowser(
  games: readonly QueuedGame[],
  { threads, signal, save, onGame }: BrowserAnalysisOptions,
): Promise<void> {
  const queue = [...games];
  let done = 0;
  const run = async () => {
    const engine = new BrowserEngine(1);
    const evaluate = browserEvaluator(engine, signal);
    try {
      for (let game = queue.shift(); game && !signal.aborted; game = queue.shift()) {
        try {
          await save(game, await analyzeGame(game, evaluate, BROWSER_DEPTHS));
        } catch (err) {
          // Одна неудачная партия не останавливает остальные.
          if (err instanceof Aborted) return;
          console.error(`Разбор партии ${game.id} не удался:`, err);
        }
        onGame(++done);
      }
    } finally {
      engine.quit();
    }
  };
  await Promise.all(Array.from({ length: Math.min(threads, games.length) }, run));
}

/** Разбор одной партии (после игры с ботом): свой движок, по окончании выключается. */
export async function analyzeMoves(moves: string[], signal: AbortSignal): Promise<MoveEval[]> {
  const engine = new BrowserEngine(1);
  try {
    return await analyzeGame({ moves }, browserEvaluator(engine, signal), BROWSER_DEPTHS);
  } finally {
    engine.quit();
  }
}
