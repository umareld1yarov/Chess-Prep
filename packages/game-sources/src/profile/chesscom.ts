import type { TimeClass } from '@chess-prep/engine';
import { z } from 'zod';
import { assertOk } from '../errors';
import { DEFAULT_USER_AGENT } from '../options';
import type { ProfileOptions } from './fetch-profile';
import { byTimeClass, type PlayerProfile, type RatingStat } from './types';

export const chessComPlayerSchema = z.object({
  username: z.string(),
  url: z.string().optional(),
  avatar: z.string().optional(),
  title: z.string().optional(),
  country: z.string().optional(),
  joined: z.number().optional(),
});

const statSchema = z.object({
  last: z.object({ rating: z.number() }),
  best: z.object({ rating: z.number() }).optional(),
  record: z.object({ win: z.number(), loss: z.number(), draw: z.number() }).optional(),
});

export const chessComStatsSchema = z.record(z.string(), z.unknown());

const STATS: Record<string, TimeClass> = {
  chess_bullet: 'bullet',
  chess_blitz: 'blitz',
  chess_rapid: 'rapid',
  chess_daily: 'correspondence',
};

/** Ответы /player/{ник} и /player/{ник}/stats → профиль. */
export function mapChessComProfile(rawPlayer: unknown, rawStats: unknown): PlayerProfile {
  const player = chessComPlayerSchema.parse(rawPlayer);
  const stats = chessComStatsSchema.parse(rawStats);
  const ratings: RatingStat[] = [];
  for (const [key, timeClass] of Object.entries(STATS)) {
    const parsed = statSchema.safeParse(stats[key]);
    if (!parsed.success) continue;
    const s = parsed.data;
    const games = s.record ? s.record.win + s.record.loss + s.record.draw : 0;
    ratings.push({
      timeClass,
      rating: s.last.rating,
      games,
      ...(s.best && { best: s.best.rating }),
      ...(s.record && { record: s.record }),
    });
  }
  const tactics = z.object({ highest: z.object({ rating: z.number() }) }).safeParse(stats.tactics);
  // Страна приходит ссылкой: https://api.chess.com/pub/country/KG.
  const country = player.country?.match(/\/([A-Z]{2})$/)?.[1];
  return {
    platform: 'chesscom',
    username: player.url?.split('/').pop() ?? player.username,
    url: player.url ?? `https://www.chess.com/member/${player.username}`,
    ...(player.avatar && { avatar: player.avatar }),
    ...(player.title && { title: player.title }),
    ...(country && { country }),
    ...(player.joined && { joinedAt: player.joined * 1000 }),
    ratings: ratings.sort(byTimeClass),
    ...(tactics.success && { puzzles: tactics.data.highest.rating }),
  };
}

export async function fetchChessComProfile(
  username: string,
  options: ProfileOptions,
): Promise<PlayerProfile> {
  const fetchFn = options.fetchFn ?? fetch;
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(username.toLowerCase())}`;
  const get = async (url: string) => {
    const res = await fetchFn(url, {
      headers: {
        'User-Agent': options.userAgent ?? DEFAULT_USER_AGENT,
        Accept: 'application/json',
      },
      ...(options.signal && { signal: options.signal }),
    });
    assertOk(res, 'chesscom', username);
    return res.json() as Promise<unknown>;
  };
  // Chess.com просит запросы последовательно.
  const player = await get(base);
  const stats = await get(`${base}/stats`);
  return mapChessComProfile(player, stats);
}
