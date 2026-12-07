import { createRequire } from 'node:module';
import { UciEngine } from './uci-engine';

const require = createRequire(import.meta.url);

/**
 * Запускает Stockfish. По умолчанию — WASM-сборка из npm-пакета `stockfish`
 * (облегчённая сеть, один поток на процесс: параллелим процессами).
 * STOCKFISH_PATH — путь к нативному бинарнику, он в несколько раз быстрее.
 */
export function startEngine(): Promise<UciEngine> {
  const native = process.env.STOCKFISH_PATH;
  if (native) return UciEngine.start(native, []);
  const stockfish = require('stockfish') as { findEngine: (type: string) => string };
  return UciEngine.start(process.execPath, [stockfish.findEngine('lite-single')]);
}
