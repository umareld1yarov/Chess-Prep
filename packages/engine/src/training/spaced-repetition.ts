import type { TrainingPosition } from './positions';

const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * Не решил — позиция вернётся завтра: в этой же сессии она повторяется один раз в конце
 * (это делает сессия, без записи), а частые возвраты каждые 10 минут копили очередь.
 */
const RETRY_MS = DAY_MS;
/** Интервалы после первых верных ответов; дальше интервал растёт в GROWTH раз. */
const FIRST_INTERVALS_DAYS = [1, 3];
const GROWTH = 2.5;
/** Считаем позицию выученной, когда интервал дорос до недели. */
export const LEARNED_INTERVAL_DAYS = 7;

/** Прогресс игрока по одной позиции. */
export interface CardState {
  /** Верных ответов подряд. */
  reps: number;
  intervalDays: number;
  dueAt: number;
  lapses: number;
}

/** Новое состояние карточки после ответа (упрощённый SM-2: верно — интервал растёт). */
export function reviewCard(card: CardState | null, correct: boolean, now: number): CardState {
  const prev = card ?? { reps: 0, intervalDays: 0, dueAt: now, lapses: 0 };
  if (!correct) {
    return { reps: 0, intervalDays: 0, dueAt: now + RETRY_MS, lapses: prev.lapses + 1 };
  }
  const intervalDays =
    FIRST_INTERVALS_DAYS[prev.reps] ?? Math.round(Math.max(prev.intervalDays, 1) * GROWTH);
  return {
    reps: prev.reps + 1,
    intervalDays,
    dueAt: now + intervalDays * DAY_MS,
    lapses: prev.lapses,
  };
}

export interface TrainingSession {
  items: TrainingPosition[];
  /** Позиций к повторению сейчас и новых в этой сессии. */
  due: number;
  fresh: number;
  /** Всего позиций из ошибок и сколько из них уже выучено. */
  total: number;
  learned: number;
  /** Когда появится следующая позиция к повторению, если сейчас повторять нечего. */
  nextDueAt: number | null;
}

/** Сессия: сначала то, что пора повторить (давно ждущие первыми), затем новые позиции. */
export function buildSession(
  positions: readonly TrainingPosition[],
  cards: ReadonlyMap<string, CardState>,
  now: number,
  size = 10,
): TrainingSession {
  const due: { p: TrainingPosition; at: number }[] = [];
  const fresh: TrainingPosition[] = [];
  let learned = 0;
  let nextDueAt: number | null = null;
  for (const p of positions) {
    const card = cards.get(p.id);
    if (!card) fresh.push(p);
    else if (card.dueAt <= now) due.push({ p, at: card.dueAt });
    else nextDueAt = nextDueAt === null ? card.dueAt : Math.min(nextDueAt, card.dueAt);
    if (card && card.intervalDays >= LEARNED_INTERVAL_DAYS) learned += 1;
  }
  due.sort((a, b) => a.at - b.at);
  const dueItems = due.slice(0, size).map((d) => d.p);
  // Новые: самые дорогие ошибки первыми — они важнее всего.
  const freshItems = [...fresh].sort((a, b) => b.loss - a.loss).slice(0, size - dueItems.length);
  return {
    items: [...dueItems, ...freshItems],
    due: dueItems.length,
    fresh: freshItems.length,
    total: positions.length,
    learned,
    nextDueAt,
  };
}
