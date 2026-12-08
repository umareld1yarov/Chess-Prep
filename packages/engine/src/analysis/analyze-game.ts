import { Chess } from 'chess.js';
import type { Game, MoveEval } from '../game';
import { winningChances } from '../mistakes/judgement';

/** Оценка позиции от движка: с точки зрения белых, лучший ход и главная линия (UCI). */
export interface EngineEval extends MoveEval {
  pv?: string[];
}

/** Быстрый проход по всем позициям партии. */
export const SHALLOW_DEPTH = 10;
/** Глубокая перепроверка только критических моментов. */
export const DEEP_DEPTH = 16;
/** Ход критический, если по быстрой оценке шансы упали хотя бы на столько (порог неточности). */
const CRITICAL_LOSS = 0.1;

/** Оценки позиций по ключу `positionKey(fen)`: из кеша или от движка. */
export type Evaluate = (fens: readonly string[], depth: number) => Promise<Map<string, EngineEval>>;

/** Ключ позиции для кеша: расстановка, очередь хода, рокировки, взятие на проходе. */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

const START_FEN = new Chess().fen();

/** Линия движка UCI → SAN; обрывается на первом невозможном ходе. */
function uciLineToSan(fen: string, uci: readonly string[]): string[] {
  const chess = new Chess(fen);
  const san: string[] = [];
  for (const move of uci) {
    try {
      san.push(
        chess.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] }).san,
      );
    } catch {
      break;
    }
  }
  return san;
}

function lossAt(ply: number, evals: readonly (MoveEval | undefined)[]): number {
  const before = ply === 0 ? { cp: 20 } : evals[ply - 1];
  const after = evals[ply];
  if (!before || !after) return 0;
  const delta = winningChances(before) - winningChances(after);
  return Math.max(0, ply % 2 === 0 ? delta : -delta);
}

/** Позиции после каждого хода; после мата позиции нет — оценивать там нечего. */
function replay(game: Pick<Game, 'moves'>): string[] {
  const chess = new Chess();
  const fens: string[] = [];
  for (const san of game.moves) {
    try {
      chess.move(san);
    } catch {
      break;
    }
    if (chess.isCheckmate()) break;
    fens.push(chess.fen());
  }
  return fens;
}

/**
 * Оценки Stockfish для партии в формате `Game.evals`: всё на малой глубине,
 * затем ходы с заметной потерей — заново на большой. Лучший ход сохраняется
 * только у неудачных ходов (как у Lichess), чтобы не раздувать партию. Глубины можно
 * уменьшить (разбор в браузере слабее нативного Stockfish).
 */
export async function analyzeGame(
  game: Pick<Game, 'moves'>,
  evaluate: Evaluate,
  depths: { shallow?: number; deep?: number } = {},
): Promise<MoveEval[]> {
  const fens = replay(game);
  if (fens.length === 0) return [];
  const shallow = await evaluate([START_FEN, ...fens], depths.shallow ?? SHALLOW_DEPTH);
  const at = (map: Map<string, EngineEval>, fen: string | undefined) =>
    fen === undefined ? undefined : map.get(positionKey(fen));
  const quick = fens.map((fen) => at(shallow, fen));

  const critical = new Set<string>();
  quick.forEach((_, ply) => {
    if (lossAt(ply, quick) < CRITICAL_LOSS) return;
    critical.add(ply === 0 ? START_FEN : (fens[ply - 1] ?? START_FEN));
    const after = fens[ply];
    if (after) critical.add(after);
  });
  const deep = await evaluate([...critical], depths.deep ?? DEEP_DEPTH);
  const best = (fen: string | undefined) => at(deep, fen) ?? at(shallow, fen);

  const final = fens.map((fen) => best(fen));
  const result: MoveEval[] = [];
  for (let ply = 0; ply < fens.length; ply++) {
    const e = final[ply];
    if (!e) break;
    const score: MoveEval = e.mate !== undefined ? { mate: e.mate } : { cp: e.cp ?? 0 };
    if (lossAt(ply, final) >= CRITICAL_LOSS) {
      const beforeFen = ply === 0 ? START_FEN : (fens[ply - 1] ?? START_FEN);
      const before = best(beforeFen);
      if (before?.best) {
        score.best = before.best;
        const line = before.pv?.[0] === before.best ? uciLineToSan(beforeFen, before.pv) : [];
        if (line.length > 0) score.line = line;
      }
    }
    result.push(score);
  }
  return result;
}
