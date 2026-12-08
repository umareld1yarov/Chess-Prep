import { z } from 'zod';
import type { TrainingPosition } from '@chess-prep/engine';

/** На чём сосредоточена тренировка: фаза партии, только зевки или ошибки в цейтноте. */
export const TRAINING_FOCUSES = ['opening', 'middlegame', 'endgame', 'blunders', 'time'] as const;
export type TrainingFocus = (typeof TRAINING_FOCUSES)[number];

export const FOCUS_LABEL: Record<TrainingFocus, string> = {
  opening: 'дебют',
  middlegame: 'миттельшпиль',
  endgame: 'эндшпиль',
  blunders: 'зевки',
  time: 'цейтнот',
};

/** ?focus=… из адреса; неизвестное значение — без фокуса. */
export function parseFocus(value: string | string[] | undefined): TrainingFocus | undefined {
  const parsed = z.enum(TRAINING_FOCUSES).safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : undefined;
}

/** Название дебюта из адреса (английское, как в базе дебютов). */
const openingSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[\p{L}\p{N} '’.,:()-]+$/u);

export function parseOpening(value: string | string[] | undefined): string | undefined {
  const parsed = openingSchema.safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : undefined;
}

export function matchesFocus(p: TrainingPosition, focus: TrainingFocus | undefined): boolean {
  if (!focus) return true;
  if (focus === 'blunders') return p.kind === 'blunder';
  if (focus === 'time') return p.timeTrouble;
  return p.phase === focus;
}

/** Сколько позиций в каждой теме (зевки и цейтнот пересекаются с фазами) и всего. */
export function countByFocus(
  positions: readonly TrainingPosition[],
): Record<TrainingFocus | 'all', number> {
  const counts = {
    all: positions.length,
    opening: 0,
    middlegame: 0,
    endgame: 0,
    blunders: 0,
    time: 0,
  };
  for (const p of positions) {
    counts[p.phase] += 1;
    if (p.kind === 'blunder') counts.blunders += 1;
    if (p.timeTrouble) counts.time += 1;
  }
  return counts;
}
