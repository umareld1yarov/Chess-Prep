import { z } from 'zod';
import { motifGroup, type MotifGroup, type TrainingPosition } from '@chess-prep/engine';

/**
 * На чём сосредоточена тренировка: фаза партии, только зевки, ошибки в цейтноте
 * или тема ошибки (фигуры без защиты, вилки и связки, мат).
 */
export const TRAINING_FOCUSES = [
  'opening',
  'middlegame',
  'endgame',
  'blunders',
  'time',
  'hanging',
  'tactics',
  'mate',
  'sacrifice',
  'convert',
  'idea',
  'check',
  'gift',
] as const;
export type TrainingFocus = (typeof TRAINING_FOCUSES)[number];

export const FOCUS_LABEL: Record<TrainingFocus, string> = {
  opening: 'дебют',
  middlegame: 'миттельшпиль',
  endgame: 'эндшпиль',
  blunders: 'зевки',
  time: 'цейтнот',
  hanging: 'фигуры без защиты',
  tactics: 'вилки и связки',
  mate: 'мат',
  sacrifice: 'жертвы',
  convert: 'реализация перевеса',
  idea: 'что хочет соперник',
  check: 'проверка перед ходом',
  gift: 'подарки соперника',
};

const isMotifFocus = (f: TrainingFocus): f is MotifGroup =>
  f === 'hanging' || f === 'tactics' || f === 'mate';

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
  if (focus === 'sacrifice') return p.sacrifice;
  if (focus === 'convert') return p.winning;
  if (focus === 'idea') return p.idea !== undefined;
  if (focus === 'check') return p.threat !== undefined;
  if (focus === 'gift') return p.gift !== undefined;
  if (isMotifFocus(focus)) return motifGroup(p.motif.type) === focus;
  return p.phase === focus;
}

/** Сколько позиций в каждой теме (зевки, цейтнот и темы ошибок пересекаются с фазами) и всего. */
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
    hanging: 0,
    tactics: 0,
    mate: 0,
    sacrifice: 0,
    convert: 0,
    idea: 0,
    check: 0,
    gift: 0,
  };
  for (const p of positions) {
    counts[p.phase] += 1;
    if (p.kind === 'blunder') counts.blunders += 1;
    if (p.timeTrouble) counts.time += 1;
    if (p.sacrifice) counts.sacrifice += 1;
    if (p.winning) counts.convert += 1;
    if (p.idea) counts.idea += 1;
    if (p.threat) counts.check += 1;
    if (p.gift) counts.gift += 1;
    const group = motifGroup(p.motif.type);
    if (group) counts[group] += 1;
  }
  return counts;
}

/** Все темы, к которым относится позиция: по ним считается точность «было → стало». */
export function positionThemes(p: TrainingPosition): TrainingFocus[] {
  return TRAINING_FOCUSES.filter((f) => matchesFocus(p, f));
}

/** Партия, из которой позиция: id — «платформа:партия:полуход». */
export const positionGame = (p: Pick<TrainingPosition, 'id'>) =>
  p.id.split(':').slice(1, -1).join(':');

/** ?game=…: тренировка на ошибках одной партии. */
export function parseGameId(value: string | string[] | undefined): string | undefined {
  const id = Array.isArray(value) ? value[0] : value;
  return id && /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : undefined;
}
