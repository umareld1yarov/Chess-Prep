import { describe, expect, it } from 'vitest';
import { sameMissedMove, withoutRepeats } from './repeat';

const m = (ply: number, bestSan?: string, gameId = 'g') => ({ gameId, ply, bestSan });

describe('withoutRepeats', () => {
  it('соседние свои ходы с тем же лучшим ходом — один раз, первый в списке', () => {
    const list = [m(10, 'Nxe5'), m(8, 'Nxe5'), m(12, 'Qh5'), m(8, 'Nxe5', 'other')];
    expect(withoutRepeats(list, (x) => x)).toEqual([
      m(10, 'Nxe5'),
      m(12, 'Qh5'),
      m(8, 'Nxe5', 'other'),
    ]);
  });

  it('далёкие ходы и неизвестный лучший ход — разные мысли', () => {
    expect(sameMissedMove(m(8, 'Nxe5'), m(14, 'Nxe5'))).toBe(false);
    expect(sameMissedMove(m(8), m(10))).toBe(false);
  });
});
