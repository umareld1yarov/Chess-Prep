import type { TrainingPosition } from './positions';

/** Партия и полуход из id «платформа:партия:полуход»; у привычек в дебюте id другой — null. */
function gameAndPly(id: string): { game: string; ply: number } | null {
  const i = id.lastIndexOf(':');
  const ply = Number(id.slice(i + 1));
  return i > 0 && Number.isInteger(ply) ? { game: id.slice(0, i), ply } : null;
}

/**
 * Та же упущенная мысль: соседние свои ходы одной партии с тем же лучшим ходом. Решать
 * такую позицию второй раз подряд — тот же ответ, а не новая задача.
 */
export function sameAnswer(a: TrainingPosition, b: TrainingPosition): boolean {
  const x = gameAndPly(a.id);
  const y = gameAndPly(b.id);
  return (
    x !== null &&
    y !== null &&
    x.game === y.game &&
    Math.abs(x.ply - y.ply) === 2 &&
    a.bestSan === b.bestSan
  );
}

/** Список без повторов той же мысли: из пары остаётся первая (список уже по важности). */
export function withoutSameAnswer(list: readonly TrainingPosition[]): TrainingPosition[] {
  const kept: TrainingPosition[] = [];
  for (const p of list) if (!kept.some((k) => sameAnswer(k, p))) kept.push(p);
  return kept;
}
