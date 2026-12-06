import { describe, expect, it } from 'vitest';
import { recencyWeight } from './recency';

const DAY = 24 * 60 * 60 * 1000;

describe('recencyWeight', () => {
  it('равен 1 для сегодняшней партии и 0.5 через период полураспада', () => {
    const now = 1000 * DAY;
    expect(recencyWeight(now, now)).toBe(1);
    expect(recencyWeight(now - 180 * DAY, now)).toBeCloseTo(0.5);
    expect(recencyWeight(now - 30 * DAY, now, 30)).toBeCloseTo(0.5);
  });

  it('не превышает 1 для партий «из будущего»', () => {
    expect(recencyWeight(2 * DAY, DAY)).toBe(1);
  });
});
