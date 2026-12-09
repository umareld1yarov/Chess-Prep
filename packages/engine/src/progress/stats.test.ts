import { describe, expect, it } from 'vitest';
import { proportionZ, rateZ, Z_SIGNIFICANT } from './stats';

describe('проверка на случайность', () => {
  it('частоты: мало ходов — разница в шуме, много ходов — значима', () => {
    // 6 и 5 ошибок на 100 ходов: на 300 ходах это шум, на 10 000 — нет.
    expect(Math.abs(rateZ(18, 300, 15, 300))).toBeLessThan(Z_SIGNIFICANT);
    expect(Math.abs(rateZ(600, 10_000, 500, 10_000))).toBeGreaterThan(Z_SIGNIFICANT);
    // Ошибки в дебюте: 9 на 160 ходов против 45 на 370 — рост настоящий.
    expect(rateZ(9, 160, 45, 370)).toBeGreaterThan(Z_SIGNIFICANT);
  });

  it('доли: 47% → 58% очков на 16 и 37 партиях — шум', () => {
    expect(Math.abs(proportionZ(7.5, 16, 21.5, 37))).toBeLessThan(Z_SIGNIFICANT);
    expect(proportionZ(20, 20, 0, 20)).toBeLessThan(-Z_SIGNIFICANT);
  });

  it('нет данных или нет событий — z = 0', () => {
    expect(rateZ(0, 100, 0, 100)).toBe(0);
    expect(rateZ(3, 0, 1, 10)).toBe(0);
    expect(proportionZ(0, 10, 0, 10)).toBe(0);
  });
});
