/**
 * Проверка «не случайно ли»: на 16 партиях разница в 15% — обычный разброс, а не прогресс.
 * z — во сколько раз разница больше ожидаемого случайного разброса; |z| ≥ 1,96 — случайность
 * маловероятна (около 5%).
 */
export const Z_SIGNIFICANT = 1.96;

/**
 * Сравнение частот (ошибок на ход): `c` событий за `n` ходов в каждом периоде.
 * Пуассоновская модель с общей частотой обоих периодов.
 */
export function rateZ(
  cEarlier: number,
  nEarlier: number,
  cRecent: number,
  nRecent: number,
): number {
  if (nEarlier <= 0 || nRecent <= 0) return 0;
  const pooled = (cEarlier + cRecent) / (nEarlier + nRecent);
  if (pooled === 0) return 0;
  const se = Math.sqrt(pooled / nEarlier + pooled / nRecent);
  return (cRecent / nRecent - cEarlier / nEarlier) / se;
}

/** Сравнение долей (партий с цейтнотом): `x` из `n` в каждом периоде. */
export function proportionZ(
  xEarlier: number,
  nEarlier: number,
  xRecent: number,
  nRecent: number,
): number {
  if (nEarlier <= 0 || nRecent <= 0) return 0;
  const pooled = (xEarlier + xRecent) / (nEarlier + nRecent);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / nEarlier + 1 / nRecent));
  if (se === 0) return 0;
  return (xRecent / nRecent - xEarlier / nEarlier) / se;
}
