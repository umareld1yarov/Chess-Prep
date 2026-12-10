import type { MyOpening, OpeningSlot, RepertoireSlot } from '@chess-prep/engine';
import { BEHIND, colorBaseline, GENERIC_FAMILIES } from './my-openings-advice';
import { OPENING_MIN_GAMES } from './openings-merge';

/** Плитка «Где теряете очки»: дебют, его результат и обычный результат этим цветом. */
export interface OpeningTile {
  slot: OpeningSlot;
  color: 'white' | 'black';
  opening: MyOpening;
  rate: number;
  baseline: number;
  tone: 'loss' | 'win';
}

export const SLOT_SHORT: Record<OpeningSlot, string> = {
  white: 'белыми',
  e4: 'против 1.e4',
  d4: 'против 1.d4',
  other: 'чёрными',
};

/** Плиток с потерей очков — не больше; плюс одна — лучший дебют, чтобы было видно и хорошее. */
const MAX_LOSS = 2;

/**
 * Плитки вместо таблиц: до двух дебютов, где уходит больше всего очков (от 5 партий,
 * на 5 п. п. хуже обычного цветом), и один лучший (на 5 п. п. лучше). «Редкие ответы»
 * вроде «1.e4 и что угодно» не берём — учить там нечего.
 */
export function openingTiles(slots: readonly RepertoireSlot[]): OpeningTile[] {
  const all = slots.flatMap((s) => {
    const baseline = colorBaseline(slots, s.color);
    if (baseline === null) return [];
    return s.openings
      .filter((o) => o.games >= OPENING_MIN_GAMES && !GENERIC_FAMILIES.has(o.family))
      .map((o) => {
        const rate = o.points / o.games;
        return {
          slot: s.slot,
          color: s.color,
          opening: o,
          rate,
          baseline,
          gain: o.points - baseline * o.games,
        };
      });
  });
  const loss = all
    .filter((t) => t.rate <= t.baseline - BEHIND)
    .sort((a, b) => a.gain - b.gain)
    .slice(0, MAX_LOSS);
  const win = all
    .filter((t) => t.rate >= t.baseline + BEHIND)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 1);
  return [...loss.map((t) => tile(t, 'loss')), ...win.map((t) => tile(t, 'win'))];
}

function tile(
  t: Omit<OpeningTile, 'tone'> & { gain: number },
  tone: OpeningTile['tone'],
): OpeningTile {
  return {
    slot: t.slot,
    color: t.color,
    opening: t.opening,
    rate: t.rate,
    baseline: t.baseline,
    tone,
  };
}
