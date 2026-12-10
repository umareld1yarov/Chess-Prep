import type { Color } from '../game';
import type { MistakeKind } from '../mistakes/judgement';
import type { Outcome } from '../player';
import type { GameCurve } from './curve';

/**
 * Что на самом деле решило партию — одной фразой над графиком:
 * - победа: `won-on-time-lost` (по времени в проигранной позиции), `won-on-time` (по времени
 *   в равной), `comeback` (отыгрались после проигранной), `converted` (довели перевес), `won`;
 * - поражение: `lost-won` (была выигранная), `lost-on-time` (по времени, на доске не хуже),
 *   `lost-blunder` (решила одна ошибка), `lost` (переиграли постепенно);
 * - ничья: `drew-won` (была выигранная), `saved` (спасли проигранную), `drew`.
 */
export type VerdictKind =
  | 'won-on-time-lost'
  | 'won-on-time'
  | 'comeback'
  | 'converted'
  | 'won'
  | 'lost-won'
  | 'lost-on-time'
  | 'lost-blunder'
  | 'lost'
  | 'drew-won'
  | 'saved'
  | 'drew';

/** Ход, который решил партию или где ушёл перевес. */
export interface VerdictTurn {
  ply: number;
  moveNumber: number;
  side: 'me' | 'opponent';
  /** Ход и вид ошибки — если на этом ходу ошибка или зевок на графике. */
  san?: string;
  error?: Exclude<MistakeKind, 'inaccuracy'>;
}

export interface GameVerdict {
  kind: VerdictKind;
  turn?: VerdictTurn;
}

/** Шансы на графике (0..1 для игрока): +3 пешки и больше — выигрыш, −3 — проигрыш. */
export const WON_POINT = 0.75;
export const LOST_POINT = 0.25;
/** Решающий ход — потеря шансов как у зевка (0,3 по шкале −1..1, то есть 0,15 на графике). */
const DECISIVE = 0.15;

/**
 * Итог партии по графику шансов, результату и часам. Без графика (партия не разобрана) — null.
 */
export function gameVerdict(input: {
  color: Color;
  outcome: Outcome;
  onTime?: 'me' | 'opponent';
  curve?: GameCurve | null;
  /** Был выигрыш на доске, а партия не выиграна. */
  missedWin?: unknown;
}): GameVerdict | null {
  const { color, outcome, onTime, curve } = input;
  const p = curve?.points;
  if (!curve || !p || p.length < 2) return null;
  const final = p[p.length - 1] ?? 0.5;
  const min = Math.min(...p);
  const max = Math.max(...p);
  const mine = (ply: number) => (ply % 2 === 0) === (color === 'white');
  const turnAt = (ply: number): VerdictTurn => {
    const mark = curve.marks.find((m) => m.ply === ply);
    return {
      ply,
      moveNumber: Math.floor(ply / 2) + 1,
      side: mine(ply) ? 'me' : 'opponent',
      ...(mark && { san: mark.san, error: mark.kind }),
    };
  };
  // Самый большой скачок шансов на своём ходу (вниз) или на ходу соперника (вверх).
  const swing = (side: 'me' | 'opponent') => {
    let best: { ply: number; size: number } | null = null;
    for (let ply = 0; ply < p.length; ply++) {
      if (mine(ply) !== (side === 'me')) continue;
      const before = ply === 0 ? 0.5 : (p[ply - 1] ?? 0.5);
      const size = side === 'me' ? before - (p[ply] ?? 0.5) : (p[ply] ?? 0.5) - before;
      if (!best || size > best.size) best = { ply, size };
    }
    return best;
  };
  const drop = swing('me');
  const rise = swing('opponent');
  const withTurn = (kind: VerdictKind, s: { ply: number; size: number } | null): GameVerdict =>
    s && s.size >= DECISIVE ? { kind, turn: turnAt(s.ply) } : { kind };

  if (outcome === 'win') {
    if (onTime === 'opponent' && final <= LOST_POINT) return withTurn('won-on-time-lost', drop);
    if (onTime === 'opponent' && final < WON_POINT) return { kind: 'won-on-time' };
    if (min <= LOST_POINT) return withTurn('comeback', rise);
    if (max >= WON_POINT) {
      const first = p.findIndex((x) => x >= WON_POINT);
      return { kind: 'converted', turn: turnAt(first) };
    }
    return { kind: 'won' };
  }
  if (outcome === 'loss') {
    if (input.missedWin) return withTurn('lost-won', drop);
    if (onTime === 'me' && final > LOST_POINT) return { kind: 'lost-on-time' };
    if (drop && drop.size >= DECISIVE) return withTurn('lost-blunder', drop);
    return { kind: 'lost' };
  }
  if (input.missedWin) return withTurn('drew-won', drop);
  if (min <= LOST_POINT) return { kind: 'saved' };
  return { kind: 'drew' };
}
