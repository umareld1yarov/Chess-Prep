import { describe, expect, it } from 'vitest';
import type { TrainingPosition } from '@chess-prep/engine';
import { countByFocus, matchesFocus, parseFocus, parseOpening } from './training-focus';

const pos = (
  phase: TrainingPosition['phase'],
  kind: TrainingPosition['kind'],
  timeTrouble = false,
  motif: TrainingPosition['motif']['type'] = 'other',
  sacrifice = false,
) => ({ phase, kind, timeTrouble, motif: { type: motif }, sacrifice }) as TrainingPosition;

describe('темы тренировки', () => {
  const positions = [
    pos('endgame', 'blunder'),
    pos('endgame', 'mistake', true),
    pos('opening', 'blunder', false, 'fork', true),
  ];

  it('считает фазы и зевки (зевки пересекаются с фазами)', () => {
    expect(countByFocus(positions)).toEqual({
      all: 3,
      opening: 1,
      middlegame: 0,
      endgame: 2,
      blunders: 2,
      time: 1,
      hanging: 0,
      tactics: 1,
      mate: 0,
      sacrifice: 1,
      convert: 0,
      idea: 0,
      check: 0,
      gift: 0,
    });
  });

  it('фильтр и разбор адреса', () => {
    expect(positions.filter((p) => matchesFocus(p, 'blunders'))).toHaveLength(2);
    expect(positions.filter((p) => matchesFocus(p, undefined))).toHaveLength(3);
    expect(positions.filter((p) => matchesFocus(p, 'time'))).toHaveLength(1);
    expect(positions.filter((p) => matchesFocus(p, 'sacrifice'))).toHaveLength(1);
    const gift = { ...positions[0], gift: { san: 'e5' } } as TrainingPosition;
    expect([gift, ...positions].filter((p) => matchesFocus(p, 'gift'))).toEqual([gift]);
    expect(parseFocus('endgame')).toBe('endgame');
    expect(parseFocus('hack')).toBeUndefined();
    expect(parseOpening("Queen's Pawn Game")).toBe("Queen's Pawn Game");
    expect(parseOpening('<script>')).toBeUndefined();
  });
});
