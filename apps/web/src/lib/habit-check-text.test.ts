import { describe, expect, it } from 'vitest';
import { habitCheckText } from './habit-check-text';

const c = (b: [number, number], r: [number, number]) => ({
  before: { reached: b[0], repeated: b[1] },
  recent: { reached: r[0], repeated: r[1] },
});

describe('habitCheckText', () => {
  it('ни разу за 2 недели — привычка уходит', () => {
    expect(habitCheckText(c([6, 6], [3, 0]), 'h6')).toEqual({
      text: 'За последние 14 дней позиция была в 3 партиях — и ни разу h6 (раньше — 6 из 6). Привычка уходит.',
      tone: 'good',
    });
  });

  it('снова тот же ход', () => {
    expect(habitCheckText(c([6, 6], [4, 2]), 'Nf6').text).toBe(
      'За последние 14 дней — снова ♘f6 2 раза из 4 (раньше — 6 из 6).',
    );
  });

  it('позиции не было — проверим позже', () => {
    expect(habitCheckText(c([6, 6], [0, 0]), 'h6').tone).toBe('neutral');
  });
});
