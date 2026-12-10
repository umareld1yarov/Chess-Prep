import type { Mistake } from './find-mistakes';

type Key = Pick<Mistake, 'gameId' | 'ply' | 'bestSan'>;

/** Тот же лучший ход, упущенный и следующим своим ходом в той же партии, — одна мысль. */
export function sameMissedMove(a: Key, b: Key): boolean {
  return (
    a.gameId === b.gameId &&
    a.bestSan !== undefined &&
    a.bestSan === b.bestSan &&
    Math.abs(a.ply - b.ply) === 2
  );
}

/**
 * Без повторов одной мысли: из соседних ошибок с тем же лучшим ходом остаётся та,
 * что раньше в списке (отсортируйте заранее — по ходу партии или по цене).
 */
export function withoutRepeats<T>(items: readonly T[], mistake: (item: T) => Key): T[] {
  const kept: T[] = [];
  for (const item of items) {
    const m = mistake(item);
    if (!kept.some((k) => sameMissedMove(mistake(k), m))) kept.push(item);
  }
  return kept;
}
