import type { PlayerAccount } from '@chess-prep/engine';
import { getSavedAccounts } from './auth';
import { parseQuery, type QueryParams } from './load-report';

/**
 * Аккаунты для страниц дебютов: из адреса (?lichess=…&chesscom=…), иначе сохранённые ники.
 * `link` добавляет к ссылке те же ники из адреса и свои параметры.
 */
export async function resolveAccounts(params: QueryParams) {
  let parsed = parseQuery(params);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  const accounts: PlayerAccount[] | null = parsed.kind === 'ok' ? parsed.accounts : null;
  const query: Record<string, string> = parsed.kind === 'ok' ? { ...parsed.query } : {};
  const link = (path: string, extra: Record<string, string> = {}) => {
    const s = new URLSearchParams({ ...query, ...extra }).toString();
    return s ? `${path}?${s}` : path;
  };
  return { accounts, query, link };
}
