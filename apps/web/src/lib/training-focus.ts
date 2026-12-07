import { z } from 'zod';
import type { TrainingPosition } from '@chess-prep/engine';

/** На чём сосредоточена тренировка: фаза партии или только зевки (из задач плана недели). */
export const TRAINING_FOCUSES = ['opening', 'middlegame', 'endgame', 'blunders'] as const;
export type TrainingFocus = (typeof TRAINING_FOCUSES)[number];

export const FOCUS_LABEL: Record<TrainingFocus, string> = {
  opening: 'дебют',
  middlegame: 'миттельшпиль',
  endgame: 'эндшпиль',
  blunders: 'зевки',
};

/** ?focus=… из адреса; неизвестное значение — без фокуса. */
export function parseFocus(value: string | string[] | undefined): TrainingFocus | undefined {
  const parsed = z.enum(TRAINING_FOCUSES).safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : undefined;
}

export function matchesFocus(p: TrainingPosition, focus: TrainingFocus | undefined): boolean {
  if (!focus) return true;
  return focus === 'blunders' ? p.kind === 'blunder' : p.phase === focus;
}
