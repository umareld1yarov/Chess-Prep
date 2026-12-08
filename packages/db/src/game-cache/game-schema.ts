import { z } from 'zod';
import type { Game } from '@chess-prep/engine';

const player = z.object({ username: z.string(), rating: z.number().optional() });

/** Проверка партии, прочитанной из кеша: схема могла измениться с момента записи. */
export const cachedGameSchema = z.object({
  id: z.string(),
  platform: z.enum(['lichess', 'chesscom']),
  url: z.string(),
  playedAt: z.number(),
  timeClass: z.enum(['bullet', 'blitz', 'rapid', 'classical', 'correspondence']),
  timeControl: z.string(),
  rated: z.boolean(),
  white: player,
  black: player,
  winner: z.enum(['white', 'black', 'draw']),
  moves: z.array(z.string()),
  opening: z.object({ eco: z.string().optional(), name: z.string().optional() }).optional(),
  evals: z
    .array(
      z.object({
        cp: z.number().optional(),
        mate: z.number().optional(),
        best: z.string().optional(),
        line: z.array(z.string()).optional(),
      }),
    )
    .optional(),
  clocks: z.array(z.number()).optional(),
  lostOnTime: z.enum(['white', 'black']).optional(),
}) satisfies z.ZodType<Game>;
