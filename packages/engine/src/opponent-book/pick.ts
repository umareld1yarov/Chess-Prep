import type { BookMove } from './book';

/**
 * Как выбирать ход соперника: `usual` — с той же частотой, что в его партиях (свежие
 * важнее), `surprise` — чаще его редкие ходы, чтобы редкий вариант не застал врасплох.
 */
export type PickMode = 'usual' | 'surprise';

/** Ход соперника из книги случайно, с весами по режиму. `random` — число из [0, 1). */
export function pickBookMove(
  moves: readonly BookMove[],
  mode: PickMode,
  random: number,
): BookMove | null {
  if (moves.length === 0) return null;
  const weights = moves.map((m) => (mode === 'usual' ? m.weight : 1 / m.games));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let left = random * total;
  for (const [i, move] of moves.entries()) {
    left -= weights[i] ?? 0;
    if (left < 0) return move;
  }
  return moves[moves.length - 1] ?? null;
}

/** Доля партий, в которых в этой позиции сыграли `move`, 0..1. */
export function moveShare(moves: readonly BookMove[], move: BookMove): number {
  const total = moves.reduce((sum, m) => sum + m.games, 0);
  return total > 0 ? move.games / total : 0;
}
