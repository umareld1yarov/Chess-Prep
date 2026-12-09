import type { TimeClass } from '@chess-prep/engine';
import { z } from 'zod';
import { assertOk } from '../errors';
import type { ProfileOptions } from './fetch-profile';
import { byTimeClass, type PlayerProfile, type RatingStat } from './types';

const perfSchema = z.object({
  games: z.number(),
  rating: z.number(),
  prog: z.number().optional(),
  prov: z.boolean().optional(),
});

export const lichessUserSchema = z.object({
  username: z.string(),
  title: z.string().optional(),
  createdAt: z.number().optional(),
  url: z.string().optional(),
  profile: z.object({ flag: z.string().optional() }).optional(),
  perfs: z.record(z.string(), z.unknown()).default({}),
});

const PERFS: Record<string, TimeClass> = {
  bullet: 'bullet',
  blitz: 'blitz',
  rapid: 'rapid',
  classical: 'classical',
  correspondence: 'correspondence',
};

/** Ответ /api/user → профиль. Контроли без партий не показываем. */
export function mapLichessUser(raw: unknown): PlayerProfile {
  const user = lichessUserSchema.parse(raw);
  const ratings: RatingStat[] = [];
  for (const [perf, timeClass] of Object.entries(PERFS)) {
    const parsed = perfSchema.safeParse(user.perfs[perf]);
    if (!parsed.success || parsed.data.games === 0) continue;
    const p = parsed.data;
    ratings.push({
      timeClass,
      rating: p.rating,
      games: p.games,
      ...(p.prog !== undefined && { progress: p.prog }),
      ...(p.prov && { provisional: true }),
    });
  }
  const puzzle = perfSchema.safeParse(user.perfs.puzzle);
  // Флаг Lichess — код страны («KG») или региона («_lichess», «GB-SCT»): берём только страны.
  const flag = user.profile?.flag;
  return {
    platform: 'lichess',
    username: user.username,
    url: user.url ?? `https://lichess.org/@/${user.username}`,
    ...(user.title && { title: user.title }),
    ...(flag && /^[A-Z]{2}$/.test(flag) && { country: flag }),
    ...(user.createdAt && { joinedAt: user.createdAt }),
    ratings: ratings.sort(byTimeClass),
    ...(puzzle.success && puzzle.data.games > 0 && { puzzles: puzzle.data.rating }),
  };
}

export async function fetchLichessProfile(
  username: string,
  options: ProfileOptions,
): Promise<PlayerProfile> {
  const fetchFn = options.fetchFn ?? fetch;
  const res = await fetchFn(`https://lichess.org/api/user/${encodeURIComponent(username)}`, {
    headers: { Accept: 'application/json' },
    ...(options.signal && { signal: options.signal }),
  });
  assertOk(res, 'lichess', username);
  return mapLichessUser(await res.json());
}
