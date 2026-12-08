import { readPositionEvals, savePositionEvals, type Db, type StoredEval } from '@chess-prep/db';
import { positionKey, type EngineEval, type Evaluate } from '@chess-prep/engine';
import type { UciEngine } from '../stockfish/uci-engine';

export interface EvalStats {
  cached: number;
  computed: number;
}

/**
 * Оценка позиций через общий кеш: что уже посчитано (не мельче нужной глубины) — берём
 * из базы, остальное считает движок и дописывает в кеш для всех пользователей.
 */
export function cachedEvaluator(db: Db, engine: UciEngine, stats: EvalStats): Evaluate {
  return async (fens, depth) => {
    const result = new Map<string, EngineEval>();
    const cached = await readPositionEvals(db, fens.map(positionKey), depth);
    const fresh = new Map<string, StoredEval>();
    for (const fen of fens) {
      const key = positionKey(fen);
      if (result.has(key)) continue;
      const hit = cached.get(key);
      // Старые оценки без линии продолжения считаем заново (линия нужна для тренировки).
      if (hit?.pv) {
        result.set(key, hit);
        stats.cached += 1;
        continue;
      }
      const e = await engine.evaluate(fen, depth);
      result.set(key, e);
      fresh.set(key, { ...e, depth });
      stats.computed += 1;
    }
    await savePositionEvals(db, fresh);
    return result;
  };
}
