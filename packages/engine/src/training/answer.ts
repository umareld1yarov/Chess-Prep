import type { Color, MoveEval } from '../game';
import { winningChances } from '../mistakes/judgement';

/**
 * Насколько ход может уступать лучшему по шансам и всё равно засчитываться:
 * половина порога неточности (0,1), то есть разница, которую человек не заметит.
 */
export const ANSWER_TOLERANCE = 0.05;

/** Оценка позиции после хода (для белых); `checkmate` — ход сразу поставил мат. */
export interface AnswerEval extends MoveEval {
  checkmate?: boolean;
}

export interface AnswerVerdict {
  /** good — засчитан, хотя движок предпочёл бы другой ход; wrong — нет. */
  kind: 'good' | 'wrong';
  /** Сколько шансов (0..2) ход теряет по сравнению с лучшим. */
  loss: number;
  /** Мат есть, но лучший ход ставил его быстрее. */
  slowerMate: boolean;
}

/** Через сколько ходов мат в пользу `mover` (0 — уже мат), или null, если мата нет. */
function mateFor(e: AnswerEval, mover: Color): number | null {
  if (e.checkmate) return 0;
  if (e.mate === undefined) return null;
  const forMover = mover === 'white' ? e.mate > 0 : e.mate < 0;
  return forMover ? Math.abs(e.mate) : null;
}

function chancesFor(e: AnswerEval, mover: Color): number {
  const sign = mover === 'white' ? 1 : -1;
  return e.checkmate ? 1 : sign * winningChances(e);
}

/**
 * Засчитывать ли другой ход вместо лучшего хода движка: сравниваем оценки позиций
 * после лучшего хода (`best`) и после хода игрока (`tried`) на одной глубине.
 * Любой мат засчитывается; в остальном — потеря шансов меньше `ANSWER_TOLERANCE`.
 */
export function judgeAnswer(best: AnswerEval, tried: AnswerEval, mover: Color): AnswerVerdict {
  const bestMate = mateFor(best, mover);
  const triedMate = mateFor(tried, mover);
  if (triedMate !== null) {
    return { kind: 'good', loss: 0, slowerMate: bestMate !== null && triedMate > bestMate };
  }
  const loss = Math.max(0, chancesFor(best, mover) - chancesFor(tried, mover));
  return { kind: loss < ANSWER_TOLERANCE ? 'good' : 'wrong', loss, slowerMate: false };
}
