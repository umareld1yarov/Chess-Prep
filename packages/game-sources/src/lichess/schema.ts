import { z } from 'zod';

const playerSchema = z.object({
  user: z.object({ name: z.string() }).optional(),
  rating: z.number().optional(),
  aiLevel: z.number().optional(),
});

const analysisEntry = z.object({
  eval: z.number().optional(),
  mate: z.number().optional(),
  best: z.string().optional(),
  variation: z.string().optional(),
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
  /** Время на часах после каждого полухода, сотые доли секунды (clocks=true). */
  clocks: z.array(z.number()).optional(),
  /** Есть, только если партию разобрали на Lichess (evals=true). analysis[i] — после хода i. */
  analysis: z.array(analysisEntry).optional(),
});

export type LichessGame = z.infer<typeof lichessGameSchema>;
