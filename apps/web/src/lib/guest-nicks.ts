import { ownNicks } from './nav-query';

/**
 * Ники гостя в браузере: открыл сайт завтра — сразу свой отчёт, а не пустая форма.
 * Вошедшему ники хранит сервер; здесь только гость.
 */
export const GUEST_NICKS_KEY = 'chess-prep:guest-nicks';

/** Свои разделы: в них без ника в адресе подставляем запомненный. */
const SELF_PATHS = ['/me', '/train', '/openings'];

export function parseNicks(raw: string | null): Record<string, string> | null {
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (typeof value !== 'object' || value === null) return null;
    const nicks: Record<string, string> = {};
    for (const key of ['lichess', 'chesscom']) {
      const v = (value as Record<string, unknown>)[key];
      if (typeof v === 'string' && v.trim()) nicks[key] = v.trim();
    }
    return Object.keys(nicks).length > 0 ? nicks : null;
  } catch {
    return null;
  }
}

/** Куда перейти с запомненными никами; null — в адресе уже есть ники или раздел чужой. */
export function restoreHref(
  pathname: string,
  params: URLSearchParams,
  saved: Record<string, string> | null,
): string | null {
  if (!saved) return null;
  const isSelf = SELF_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  // «Я против соперника»: вы — me_…, ник соперника в адресе не трогаем.
  if (pathname !== '/vs' && !isSelf) return null;
  if (ownNicks(pathname, params)) return null;
  const prefix = pathname === '/vs' ? 'me_' : '';
  const query = new URLSearchParams(params);
  for (const [k, v] of Object.entries(saved)) query.set(prefix + k, v);
  return `${pathname}?${query.toString()}`;
}
