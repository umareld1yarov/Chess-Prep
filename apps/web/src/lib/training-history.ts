import { useSyncExternalStore } from 'react';
import type { Attempt } from '@chess-prep/engine';

/**
 * История попыток тренировки в браузере — одна на страницу: серия дней, итог дня
 * и «было → стало» видят одни и те же данные. Вошедшему её отдаёт сервер (таблица
 * training_attempts), гостю — localStorage этого браузера.
 */
const KEY = 'chess-prep:training-attempts';
/** Гостю хватит последних попыток: ~3 месяца ежедневных сессий. */
const LOCAL_LIMIT = 1500;

let attempts: Attempt[] = [];
let guest = true;
let ready = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readLocal(): Attempt[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (a): a is Attempt =>
            typeof a === 'object' &&
            a !== null &&
            typeof (a as Attempt).day === 'string' &&
            typeof (a as Attempt).correct === 'boolean' &&
            Array.isArray((a as Attempt).themes),
        )
      : [];
  } catch {
    return [];
  }
}

/** Начальная история: с сервера (вошёл) или из браузера (гость, `server` = null). */
export function initHistory(server: Attempt[] | null): void {
  if (server === null) {
    if (ready && guest) return;
    attempts = readLocal();
  } else if (guest || server.length >= attempts.length) {
    // Свежая история с сервера; короче нашей — значит, ответы этой страницы ещё в пути.
    attempts = server;
  }
  guest = server === null;
  ready = true;
  emit();
}

export function addAttempt(a: Attempt): void {
  attempts = [...attempts, a];
  if (guest) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(attempts.slice(-LOCAL_LIMIT)));
    } catch {
      // Приватный режим или переполнение: история останется до перезагрузки.
    }
  }
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY: Attempt[] = [];

/** Попытки и готовность (до загрузки из браузера серию не показываем — не мигаем нулём). */
export function useHistory(): { attempts: Attempt[]; ready: boolean } {
  const list = useSyncExternalStore(
    subscribe,
    () => attempts,
    () => EMPTY,
  );
  const isReady = useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  );
  return { attempts: list, ready: isReady };
}

/** Гость (история в браузере): повторений по расписанию у него нет — тексты не обещают их. */
export function useGuest(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => guest,
    () => true,
  );
}
