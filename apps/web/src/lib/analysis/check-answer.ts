import { Chess } from 'chess.js';
import { judgeAnswer, type AnswerEval, type AnswerVerdict, type Color } from '@chess-prep/engine';
import { browserEngine } from './browser-engine';

/** Глубина проверки хода: 1–2 секунды на обычном компьютере. */
const CHECK_DEPTH = 14;
/** Дольше не ждём (слабый телефон, движок не загрузился) — засчитываем по-старому. */
const CHECK_TIMEOUT_MS = 8000;

export interface CheckedAnswer {
  verdict: AnswerVerdict;
  /** Оценка после лучшего хода движка и после хода игрока (для белых). */
  best: AnswerEval;
  tried: AnswerEval;
}

/** Оценка позиции после хода `uci`; мат и ничья — без движка. */
async function evalAfter(fen: string, uci: string): Promise<AnswerEval | null> {
  const chess = new Chess(fen);
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' });
  if (chess.isCheckmate()) return { checkmate: true };
  if (chess.isDraw()) return { cp: 0 };
  const line = await browserEngine().evaluate(chess.fen(), CHECK_DEPTH);
  if (!line) return null;
  return line.mate !== undefined ? { mate: line.mate } : { cp: line.cp ?? 0 };
}

async function check(
  fen: string,
  bestUci: string,
  triedUci: string,
  mover: Color,
): Promise<CheckedAnswer | null> {
  // По очереди: движок один, второй запрос прервал бы первый.
  const best = await evalAfter(fen, bestUci);
  if (!best) return null;
  const tried = await evalAfter(fen, triedUci);
  if (!tried) return null;
  return { verdict: judgeAnswer(best, tried, mover), best, tried };
}

/**
 * Проверка хода, который не совпал с ходом движка: не хуже ли он лучшего.
 * null — проверить не удалось (тогда засчитывается только ход движка).
 */
export function checkAlternative(
  fen: string,
  bestUci: string,
  triedUci: string,
  mover: Color,
): Promise<CheckedAnswer | null> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), CHECK_TIMEOUT_MS));
  return Promise.race([check(fen, bestUci, triedUci, mover).catch(() => null), timeout]);
}
