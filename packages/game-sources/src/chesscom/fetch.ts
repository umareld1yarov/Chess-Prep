import type { Game } from '@chess-prep/engine';
import { assertOk, GameSourceError } from '../errors';
import { DEFAULT_USER_AGENT, type FetchGamesOptions } from '../options';
import { mapChessComGame } from './map';
import { chessComArchivesSchema, chessComGameSchema, chessComMonthSchema } from './schema';

const API = 'https://api.chess.com/pub/player';

/** Конец месяца архива ".../games/2026/03" (= начало следующего) в мс; NaN, если URL не распознан. */
function archiveMonthEnd(url: string): number {
  const m = url.match(/\/(\d{4})\/(\d{2})$/);
  return m ? Date.UTC(Number(m[1]), Number(m[2]), 1) : NaN;
}

/**
 * Скачивает партии игрока с Chess.com: список архивов, затем помесячно от свежих к старым,
 * пока не наберётся `max` партий. Запросы идут последовательно, как просит Chess.com.
 */
export async function fetchChessComGames(
  username: string,
  options: FetchGamesOptions,
): Promise<Game[]> {
  const fetchFn = options.fetchFn ?? fetch;
  const user = username.toLowerCase();
  const request = async (url: string): Promise<unknown> => {
    const res = await fetchFn(url, {
      headers: {
        'User-Agent': options.userAgent ?? DEFAULT_USER_AGENT,
        Accept: 'application/json',
      },
      ...(options.signal && { signal: options.signal }),
    });
    assertOk(res, 'chesscom', username);
    return res.json();
  };
  // Большие месячные архивы иногда обрываются по сети: один повтор, затем понятная ошибка.
  const get = async (url: string): Promise<unknown> => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await request(url);
      } catch (err) {
        if (!(err instanceof TypeError) || options.signal?.aborted) throw err;
        if (attempt >= 2) {
          throw new GameSourceError('Сетевая ошибка при загрузке с Chess.com', 'chesscom');
        }
      }
    }
  };

  const { archives } = chessComArchivesSchema.parse(
    await get(`${API}/${encodeURIComponent(user)}/games/archives`),
  );

  const games: Game[] = [];
  for (const archiveUrl of [...archives].reverse()) {
    if (games.length >= options.max) break;
    if (options.since !== undefined && archiveMonthEnd(archiveUrl) < options.since) break;

    const month = chessComMonthSchema.parse(await get(archiveUrl));
    const monthGames: Game[] = [];
    for (const raw of month.games) {
      const parsed = chessComGameSchema.safeParse(raw);
      const game = parsed.success ? mapChessComGame(parsed.data) : null;
      if (game && (options.since === undefined || game.playedAt >= options.since)) {
        monthGames.push(game);
      }
    }
    monthGames.sort((a, b) => b.playedAt - a.playedAt);
    games.push(...monthGames.slice(0, options.max - games.length));
  }
  return games;
}
