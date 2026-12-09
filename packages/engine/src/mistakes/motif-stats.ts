import type { Mistake } from './find-mistakes';
import { MOTIF_TYPES, type MotifType } from './motif';

/** Меньше ошибок одного типа — не называем его «твоей привычкой». */
export const MOTIF_MIN_COUNT = 4;
/**
 * Доля среди ошибок, которые удалось назвать простыми словами, с которой тип — главный.
 * Считаем не от всех: «просто ухудшил позицию» бывает часто и размывает долю.
 */
const MOTIF_MIN_SHARE = 0.3;
const MAX_EXAMPLES = 3;

export interface MotifStat {
  type: MotifType;
  /** Ошибок и зевков этого типа. */
  count: number;
  /** Из них — угроза соперника была на доске ещё до хода. */
  ignored: number;
  /** Доля от всех ошибок и зевков, 0..1. */
  share: number;
  /** Самые дорогие примеры — по одному на партию. */
  examples: Mistake[];
}

/**
 * Сколько ошибок и зевков каждого типа (неточности не считаем), по убыванию.
 * 'other' в список не попадает: это «ход ухудшил позицию», а не привычка.
 */
export function motifStats(
  mistakes: readonly Mistake[],
  severity: (m: Mistake) => number,
): MotifStat[] {
  const errors = mistakes.filter((m) => m.kind !== 'inaccuracy');
  if (errors.length === 0) return [];
  return MOTIF_TYPES.filter((t) => t !== 'other')
    .map((type) => {
      const own = errors
        .filter((m) => m.motif.type === type)
        .sort((a, b) => severity(b) - severity(a));
      const seen = new Set<string>();
      const examples = own
        .filter((m) => !seen.has(m.gameId) && seen.add(m.gameId))
        .slice(0, MAX_EXAMPLES);
      const ignored = own.filter((m) => m.motif.ignored).length;
      return { type, count: own.length, ignored, share: own.length / errors.length, examples };
    })
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** Главная привычка: тип, которого достаточно много и в абсолютных числах, и в доле. */
export function mainMotif(stats: readonly MotifStat[]): MotifStat | null {
  const top = stats[0];
  const named = stats.reduce((sum, s) => sum + s.count, 0);
  return top && top.count >= MOTIF_MIN_COUNT && top.count >= named * MOTIF_MIN_SHARE ? top : null;
}
