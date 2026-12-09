import { JUDGEMENT_THRESHOLDS } from '../mistakes/judgement';
import type { GamePhase } from '../mistakes/phase';
import type { BotStyle } from './style';

/** Ход-кандидат от движка и сколько шансов (0..2) он теряет против лучшего. */
export interface BotCandidate {
  uci: string;
  loss: number;
}

const threshold = (kind: 'mistake' | 'blunder') =>
  JUDGEMENT_THRESHOLDS.find(([k]) => k === kind)?.[1] ?? 0;
const MISTAKE = threshold('mistake');
const BLUNDER = threshold('blunder');

/** Что бот решил сделать этим ходом. */
export type BotIntent = 'normal' | 'mistake' | 'blunder';

/**
 * Ход бота среди кандидатов движка. С вероятностью из стиля (по фазе) — ошибка или зевок,
 * причём самый «человеческий» из подходящих: наименьшая потеря в своём диапазоне.
 * Иначе — нормальный ход: чем меньше потеря, тем вероятнее (разброс — `style.spread`).
 * `random` — числа из [0, 1).
 */
export function chooseBotMove(
  candidates: readonly BotCandidate[],
  style: BotStyle,
  phase: GamePhase,
  random: () => number,
): { move: BotCandidate; intent: BotIntent } | null {
  if (candidates.length === 0) return null;
  const { mistake, blunder } = style.errors[phase];
  const roll = random();
  const cheapest = (from: number, to: number) =>
    candidates.filter((c) => c.loss >= from && c.loss < to).sort((a, b) => a.loss - b.loss)[0];

  if (roll < blunder) {
    const move = cheapest(BLUNDER, Infinity);
    if (move) return { move, intent: 'blunder' };
  } else if (roll < blunder + mistake) {
    const move = cheapest(MISTAKE, BLUNDER);
    if (move) return { move, intent: 'mistake' };
  }

  const normal = candidates.filter((c) => c.loss < MISTAKE);
  const pool = normal.length > 0 ? normal : candidates;
  const weights = pool.map((c) => Math.exp(-c.loss / Math.max(style.spread, 1e-3)));
  const total = weights.reduce((s, w) => s + w, 0);
  let left = random() * total;
  for (const [i, move] of pool.entries()) {
    left -= weights[i] ?? 0;
    if (left < 0) return { move, intent: 'normal' };
  }
  const move = pool[pool.length - 1];
  return move ? { move, intent: 'normal' } : null;
}
