import { z } from 'zod';

export const chessComArchivesSchema = z.object({ archives: z.array(z.string()) });

const playerSchema = z.object({
  username: z.string(),
  rating: z.number().optional(),
  result: z.string(),
});

/** Партия из помесячного архива `/pub/player/{username}/games/{YYYY}/{MM}`. */
export const chessComGameSchema = z.object({
  url: z.string(),
  uuid: z.string().optional(),
  pgn: z.string().optional(),
  time_control: z.string(),
  end_time: z.number(),
  rated: z.boolean(),
  time_class: z.string(),
  rules: z.string(),
  eco: z.string().optional(),
  white: playerSchema,
  black: playerSchema,
});

export const chessComMonthSchema = z.object({
  // Отдельные партии валидируем поштучно, чтобы одна странная запись не ломала весь месяц.
  games: z.array(z.unknown()),
});

export type ChessComGame = z.infer<typeof chessComGameSchema>;
