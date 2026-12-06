const DAY_MS = 24 * 60 * 60 * 1000;

/** По умолчанию партия полугодовой давности весит вдвое меньше сегодняшней. */
export const DEFAULT_HALF_LIFE_DAYS = 180;

/** Вес партии по свежести: 1 для сегодняшней, 0.5 через `halfLifeDays` и т.д. */
export function recencyWeight(
  playedAt: number,
  now: number,
  halfLifeDays = DEFAULT_HALF_LIFE_DAYS,
): number {
  const ageDays = Math.max(0, now - playedAt) / DAY_MS;
  return Math.pow(0.5, ageDays / halfLifeDays);
}
