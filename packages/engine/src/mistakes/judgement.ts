import type { Color, MoveEval } from '../game';

export type MistakeKind = 'inaccuracy' | 'mistake' | 'blunder';

/** Оценка стартовой позиции: перед первым ходом у белых небольшой перевес. */
export const START_EVAL: MoveEval = { cp: 20 };

/** Насколько упали шансы, чтобы ход считался неточностью / ошибкой / зевком (как на Lichess). */
export const JUDGEMENT_THRESHOLDS: readonly [MistakeKind, number][] = [
  ['blunder', 0.3],
  ['mistake', 0.2],
  ['inaccuracy', 0.1],
];

const CP_CAP = 1000;

/**
 * Шансы белых от −1 (чёрные выигрывают) до 1 (белые выигрывают).
 * Та же логистическая кривая, что у Lichess: +1 пешка в равной позиции весит много,
 * а в позиции +8 уже почти ничего не меняет.
 */
export function winningChances(e: MoveEval): number {
  if (e.mate !== undefined) return e.mate >= 0 ? 1 : -1;
  const cp = Math.max(-CP_CAP, Math.min(CP_CAP, e.cp ?? 0));
  return 2 / (1 + Math.exp(-0.00368208 * cp)) - 1;
}

/** Сколько шансов (0..2) потерял сыгравший `mover`, переведя позицию из `before` в `after`. */
export function chanceLoss(before: MoveEval, after: MoveEval, mover: Color): number {
  const delta = winningChances(before) - winningChances(after);
  return Math.max(0, mover === 'white' ? delta : -delta);
}

/** Классификация хода по потере шансов; null — нормальный ход. */
export function judge(loss: number): MistakeKind | null {
  for (const [kind, threshold] of JUDGEMENT_THRESHOLDS) if (loss >= threshold) return kind;
  return null;
}
