import { JUDGEMENT_THRESHOLDS } from '../mistakes/judgement';
import type { MotifType } from '../mistakes/motif';
import type { GamePhase } from '../mistakes/phase';
import type { BotStyle } from './style';

/** Ход-кандидат от движка и сколько шансов (0..2) он теряет против лучшего. */
export interface BotCandidate {
  uci: string;
  loss: number;
  /**
   * Потеря в пешках. В большом перевесе шансы почти не меняются (+8 и +11 — оба «выиграно»),
   * и без неё бот раздавал бы фигуры, как будто это всё равно.
   */
  pawnLoss?: number;
}

const threshold = (kind: 'mistake' | 'blunder') =>
  JUDGEMENT_THRESHOLDS.find(([k]) => k === kind)?.[1] ?? 0;
const MISTAKE = threshold('mistake');
const BLUNDER = threshold('blunder');

/** Какой вид ошибки делает ход-кандидат (считается только для ошибок и зевков). */
export type MotifOf = (candidate: BotCandidate) => MotifType;

/** Вес вида ошибки, которой у него не было: такие тоже случаются, но редко. */
const UNUSUAL_MOTIF = 0.05;
/** Насколько бот предпочитает ошибку подешевле среди подходящих (в шансах). */
const CHEAPER = 0.4;

/** Пешка потери материала в нормальном выборе весит как столько шансов. */
const PAWN_AS_CHANCES = 0.1;
const effectiveLoss = (c: BotCandidate) => Math.max(c.loss, (c.pawnLoss ?? 0) * PAWN_AS_CHANCES);

/** Что бот решил сделать этим ходом. */
export type BotIntent = 'normal' | 'mistake' | 'blunder';

/**
 * Ход бота среди кандидатов движка. С вероятностью из стиля (по фазе) — ошибка или зевок,
 * какого вида — с его частотой (`pickError`).
 * Иначе — нормальный ход: чем меньше потеря, тем вероятнее (разброс — `style.spread`).
 * `random` — числа из [0, 1).
 */
export function chooseBotMove(
  candidates: readonly BotCandidate[],
  style: BotStyle,
  phase: GamePhase,
  random: () => number,
  motifOf?: MotifOf,
): { move: BotCandidate; intent: BotIntent; motif?: MotifType } | null {
  if (candidates.length === 0) return null;
  const { mistake, blunder } = style.errors[phase];
  const roll = random();
  const intent: BotIntent | null =
    roll < blunder ? 'blunder' : roll < blunder + mistake ? 'mistake' : null;
  if (intent) {
    const [from, to] = intent === 'blunder' ? [BLUNDER, Infinity] : [MISTAKE, BLUNDER];
    const pool = candidates.filter((c) => c.loss >= from && c.loss < to);
    const error = pickError(pool, style, random, motifOf);
    if (error) return { ...error, intent };
  }

  const normal = candidates.filter((c) => c.loss < MISTAKE);
  const pool = normal.length > 0 ? normal : candidates;
  const weights = pool.map((c) => Math.exp(-effectiveLoss(c) / Math.max(style.spread, 1e-3)));
  const total = weights.reduce((s, w) => s + w, 0);
  let left = random() * total;
  for (const [i, move] of pool.entries()) {
    left -= weights[i] ?? 0;
    if (left < 0) return { move, intent: 'normal' };
  }
  const move = pool[pool.length - 1];
  return move ? { move, intent: 'normal' } : null;
}

/**
 * Ошибка из подходящих по потере. Без данных о его ошибках — самая дешёвая (так ошибается
 * человек: не видит одного хода, а не отдаёт всё подряд). С данными — вид ошибки выбирается
 * с его частотой, при равных видах дешевле вероятнее.
 */
function pickError(
  pool: readonly BotCandidate[],
  style: BotStyle,
  random: () => number,
  motifOf?: MotifOf,
): { move: BotCandidate; motif?: MotifType } | null {
  const sorted = [...pool].sort((a, b) => a.loss - b.loss);
  const cheapest = sorted[0];
  if (!cheapest) return null;
  if (!style.motifs || !motifOf) {
    return { move: cheapest, ...(motifOf && { motif: motifOf(cheapest) }) };
  }
  const motifs = style.motifs;
  const typed = sorted.map((move) => ({ move, motif: motifOf(move) }));
  const weights = typed.map(
    ({ move, motif }) =>
      ((motif === 'other' ? 0 : (motifs[motif] ?? 0)) + UNUSUAL_MOTIF) *
      Math.exp(-(move.loss - cheapest.loss) / CHEAPER),
  );
  const total = weights.reduce((sum, w) => sum + w, 0);
  let left = random() * total;
  for (const [i, choice] of typed.entries()) {
    left -= weights[i] ?? 0;
    if (left < 0) return choice;
  }
  return typed[typed.length - 1] ?? null;
}
