import type { Game } from '@chess-prep/engine';
import { assertOk, GameSourceError } from '../errors';
import { readNdjson } from '../ndjson';
import type { FetchGamesOptions } from '../options';
import { mapLichessGame } from './map';
import { lichessGameSchema } from './schema';

const PERF_TYPES = 'ultraBullet,bullet,blitz,rapid,classical,correspondence';

export function lichessGamesUrl(username: string, options: FetchGamesOptions): string {
  const params = new URLSearchParams({
    max: String(options.max),
    perfType: PERF_TYPES,
    moves: 'true',
    opening: 'true',
    clocks: 'false',
    evals: 'false',
    pgnInJson: 'false',
    sort: 'dateDesc',
  });
  if (options.since !== undefined) params.set('since', String(options.since));
  return `https://lichess.org/api/games/user/${encodeURIComponent(username)}?${params}`;
}

/** Скачивает партии игрока с Lichess (NDJSON-стрим, без авторизации). */
export async function fetchLichessGames(
  username: string,
  options: FetchGamesOptions,
): Promise<Game[]> {
  const fetchFn = options.fetchFn ?? fetch;
  const res = await fetchFn(lichessGamesUrl(username, options), {
    headers: { Accept: 'application/x-ndjson' },
    ...(options.signal && { signal: options.signal }),
  });
  assertOk(res, 'lichess', username);
  if (!res.body) throw new GameSourceError('Lichess вернул пустой ответ', 'lichess');

  const games: Game[] = [];
  for await (const raw of readNdjson(res.body)) {
    const parsed = lichessGameSchema.safeParse(raw);
    if (!parsed.success) continue;
    const game = mapLichessGame(parsed.data);
    if (game) games.push(game);
  }
  return games;
}
