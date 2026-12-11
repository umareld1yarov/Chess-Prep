import type { MotifGroup } from '@chess-prep/engine';

/** Привычка соперника по теме его ошибок — «что он делает», простыми словами. */
export const MOTIF_GROUP_HABIT: Record<MotifGroup, string> = {
  hanging: 'оставляет фигуры без защиты',
  tactics: 'пропускает вилки и связки',
  mate: 'не замечает угрозу мата',
};
