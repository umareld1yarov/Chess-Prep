import { Chess } from 'chess.js';
import type { Game, MoveEval } from '../game';

/** Сколько полуходов линии после лучшего хода храним (как у Lichess и воркера). */
const MAX_LINE = 10;
const UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

const playUci = (chess: Chess, uci: string) =>
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/** Лучший ход и линия проверяются по позиции до хода: невозможный ход — повод отказать. */
function checkBest(fen: string, e: MoveEval): boolean {
  if (e.best === undefined) return e.line === undefined;
  if (!UCI_MOVE.test(e.best)) return false;
  const chess = new Chess(fen);
  try {
    const san = playUci(chess, e.best).san;
    if (e.line === undefined) return true;
    if (e.line.length === 0 || e.line.length > MAX_LINE || e.line[0] !== san) return false;
    for (const move of e.line.slice(1)) chess.move(move);
    return true;
  } catch {
    return false;
  }
}

/**
 * Оценки партии, присланные не нашим воркером (браузер пользователя): ходы движка обязаны быть
 * возможными в своих позициях, оценок не больше, чем ходов. Не прошли — null, сохранять нельзя.
 */
export function checkEvals(game: Game, evals: readonly MoveEval[]): MoveEval[] | null {
  if (evals.length > game.moves.length) return null;
  const chess = new Chess();
  const result: MoveEval[] = [];
  for (const [ply, e] of evals.entries()) {
    const hasCp = e.cp !== undefined;
    if (hasCp === (e.mate !== undefined)) return null;
    if (!checkBest(chess.fen(), e)) return null;
    result.push({
      ...(e.mate !== undefined ? { mate: e.mate } : { cp: e.cp ?? 0 }),
      ...(e.best !== undefined && { best: e.best }),
      ...(e.line !== undefined && { line: [...e.line] }),
    });
    try {
      chess.move(game.moves[ply] ?? '');
    } catch {
      return null;
    }
  }
  return result;
}
