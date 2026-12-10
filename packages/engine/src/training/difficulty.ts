import type { MotifType } from '../mistakes/motif';
import type { TrainingPosition } from './positions';

/** Упущенное самим игроком: мат, взятие, вилка — лучший ход виден как удар. */
const MISSED: readonly MotifType[] = ['missed-mate', 'missed-capture', 'missed-fork'];

/**
 * Явная позиция: лучший ход что-то делает сразу — мат, шах, взятие, превращение или
 * упущенный удар (вилка, взятие, мат). Такой ход на уровне 1000–1800 реально найти,
 * и он учит искать тактику. Тонкая — тихий ход, который просто держит позицию: его
 * не находят, а угадывают, поэтому в тренировке на сегодня их немного.
 */
export function isClearPosition(p: Pick<TrainingPosition, 'bestSan' | 'motif'>): boolean {
  return /[x+#=]/.test(p.bestSan) || MISSED.includes(p.motif.type);
}
