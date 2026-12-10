/**
 * Дата прошлого захода в «Мою игру» — в localStorage этого браузера, отдельно на каждый набор
 * ников. Пока открыта вкладка (и не дольше `VISIT_GAP`), «прошлый заход» не сдвигается: отчёт
 * обновляется после разбора партий, и строка «С прошлого входа» не должна от этого пропадать.
 */
const LOCAL = 'chess-prep:last-visit:';
const SESSION = 'chess-prep:visit-session:';
/** Новый заход — если вкладка простояла дольше этого. */
const VISIT_GAP = 2 * 60 * 60 * 1000;

interface VisitSession {
  /** Прошлый заход, с которым сравниваем; null — первый заход. */
  prev: number | null;
  seen: number;
}

/** Чистая часть: из сохранённого и времени — с чем сравнивать и что записать. */
export function resolveVisit(
  stored: { last: number | null; session: VisitSession | null },
  now: number,
): { prev: number | null; session: VisitSession; last: number } {
  const { session } = stored;
  if (session && now - session.seen < VISIT_GAP) {
    return { prev: session.prev, session: { ...session, seen: now }, last: now };
  }
  return { prev: stored.last, session: { prev: stored.last, seen: now }, last: now };
}

const toNumber = (raw: string | null): number | null => {
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function readSession(raw: string | null): VisitSession | null {
  try {
    const s: unknown = raw ? JSON.parse(raw) : null;
    if (typeof s !== 'object' || s === null) return null;
    const { prev, seen } = s as Partial<VisitSession>;
    if (typeof seen !== 'number' || (prev !== null && typeof prev !== 'number')) return null;
    return { prev: prev ?? null, seen };
  } catch {
    return null;
  }
}

/** Отметить заход и вернуть прошлый (null — первый или хранилище недоступно). */
export function markVisit(key: string, now: number): number | null {
  try {
    const { prev, session, last } = resolveVisit(
      {
        last: toNumber(window.localStorage.getItem(LOCAL + key)),
        session: readSession(window.sessionStorage.getItem(SESSION + key)),
      },
      now,
    );
    window.localStorage.setItem(LOCAL + key, String(last));
    window.sessionStorage.setItem(SESSION + key, JSON.stringify(session));
    return prev;
  } catch {
    return null;
  }
}
