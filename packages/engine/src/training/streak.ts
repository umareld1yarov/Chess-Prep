/** Одна попытка решить позицию: день (местная дата игрока «ГГГГ-ММ-ДД»), верно ли, темы. */
export interface Attempt {
  day: string;
  correct: boolean;
  /** Темы позиции: «hanging», «blunders», «middlegame»… — для точности по темам. */
  themes: readonly string[];
}

/** Итог дня тренировки. */
export interface DayStat {
  day: string;
  solved: number;
  total: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** «2026-12-10» + n дней. */
export function addDays(day: string, n: number): string {
  return fromMs(toMs(day) + n * DAY_MS);
}

/** Дней между датами (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toMs(b) - toMs(a)) / DAY_MS);
}

/** Попытки по дням, от старых к новым. */
export function trainingDays(attempts: readonly Attempt[]): DayStat[] {
  const byDay = new Map<string, DayStat>();
  for (const a of attempts) {
    const stat = byDay.get(a.day) ?? { day: a.day, solved: 0, total: 0 };
    stat.total += 1;
    if (a.correct) stat.solved += 1;
    byDay.set(a.day, stat);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Серия: сколько дней подряд игрок тренировался, считая сегодня. Сегодня ещё не занимался —
 * серия не сгорела, считаем до вчера (сегодня её можно продлить).
 */
export function streakDays(days: readonly string[], today: string): number {
  const set = new Set(days);
  let day = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** Тема, на которой ошибались чаще всего (по нерешённым), среди `themes`; null — все решены. */
export function weakestTheme(
  attempts: readonly Attempt[],
  themes: readonly string[],
): string | null {
  let best: { theme: string; missed: number } | null = null;
  for (const theme of themes) {
    const missed = attempts.filter((a) => !a.correct && a.themes.includes(theme)).length;
    if (missed > 0 && (!best || missed > best.missed)) best = { theme, missed };
  }
  return best?.theme ?? null;
}

/** Тренировка дня: сколько попыток сегодня, сколько решено и выполнена ли норма. */
export interface TodayProgress {
  attempts: number;
  solved: number;
  done: boolean;
}

/**
 * Сегодняшние попытки против нормы `size` (тренировка на сегодня — 12 позиций).
 * После нормы «на сегодня» сделано: дальше — дополнительные позиции, а не новая норма.
 */
export function todayProgress(
  attempts: readonly Attempt[],
  today: string,
  size: number,
): TodayProgress {
  const mine = attempts.filter((a) => a.day === today);
  const solved = mine.filter((a) => a.correct).length;
  // Позиций нет — и нормы нет: «сегодня сделано» без единой попытки было бы неправдой.
  return { attempts: mine.length, solved, done: size > 0 && mine.length >= size };
}
