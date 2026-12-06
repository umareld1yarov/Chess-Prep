import { z } from 'zod';

const playerSchema = z.object({
  user: z.object({ name: z.string() }).optional(),
  rating: z.number().optional(),
  aiLevel: z.number().optional(),
});

/** Партия из выгрузки `GET /api/games/user/{username}` (NDJSON, opening=true, moves=true). */
export const lichessGameSchema = z.object({
  id: z.string(),
  rated: z.boolean(),
  variant: z.string(),
  speed: z.string(),
  createdAt: z.number(),
  status: z.string(),
  players: z.object({ white: playerSchema, black: playerSchema }),
  winner: z.enum(['white', 'black']).optional(),
  opening: z.object({ eco: z.string(), name: z.string() }).optional(),
  moves: z.string().default(''),
  clock: z.object({ initial: z.number(), increment: z.number() }).optional(),
  daysPerTurn: z.number().optional(),
});

export type LichessGame = z.infer<typeof lichessGameSchema>;
