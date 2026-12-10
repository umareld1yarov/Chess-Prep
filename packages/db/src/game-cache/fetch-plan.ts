import type { Game } from '@chess-prep/engine';

/**
 * Сколько партии игрока считаются свежими: повторный отчёт в этот срок не ходит на площадку.
 * 5 минут, а не больше: сыграл блиц 3+0 (~6 минут) и зашёл — «Последняя партия» должна быть
 * этой партией. Докачка после этого срока — только новые партии (since), это дёшево.
 */
export const CACHE_FRESH_MS = 5 * 60 * 1000;

export interface FetchState {
  /** Когда игрока последний раз скачивали, мс с эпохи Unix. */
  fetchedAt: number;
  /** Самая свежая партия в кеше; null — партий не было. */
  newestPlayedAt: number | null;
}

export type FetchPlan =
  /** Кеш свежий — берём партии из базы. */
  | { kind: 'cached' }
  /** Качаем с площадки: всё (since не задан) или только новые партии. */
  | { kind: 'fetch'; since?: number };

/** Решает, идти ли на площадку и с какого момента качать. Чистая функция. */
export function planFetch(
  state: FetchState | null,
  now: number,
  freshMs = CACHE_FRESH_MS,
): FetchPlan {
  if (!state) return { kind: 'fetch' };
  if (now - state.fetchedAt < freshMs) return { kind: 'cached' };
  // Партий ещё не было — качаем заново целиком; иначе только то, что сыграно после последней.
  if (state.newestPlayedAt === null) return { kind: 'fetch' };
  return { kind: 'fetch', since: state.newestPlayedAt + 1 };
}

/** В кеше старые партии без часов: ни у одной из последних партий с часами нет времени. */
export function needsClockBackfill(recent: readonly Game[]): boolean {
  const timed = recent.filter((g) => g.timeClass !== 'correspondence');
  return timed.length > 0 && timed.every((g) => !g.clocks);
}
