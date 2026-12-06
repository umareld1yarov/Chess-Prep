import { describe, expect, it } from 'vitest';
import { gamesLabel, moveLabel, percent } from './format';

describe('format', () => {
  it('склоняет «партия»', () => {
    expect([1, 2, 5, 11, 21, 22, 112].map(gamesLabel)).toEqual([
      '1 партия',
      '2 партии',
      '5 партий',
      '11 партий',
      '21 партия',
      '22 партии',
      '112 партий',
    ]);
  });

  it('нумерует ходы', () => {
    expect(moveLabel(1, 'e4')).toBe('1. e4');
    expect(moveLabel(2, 'c5')).toBe('1… c5');
    expect(moveLabel(5, 'Bb5')).toBe('3. Bb5');
  });

  it('округляет проценты', () => {
    expect(percent(0.625)).toBe('63%');
  });
});
