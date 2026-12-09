import { parseTimeControl, type Color, type Game } from '@chess-prep/engine';
import type { QueryParams, ReportQuery } from './load-report';

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** ?game=…&ply=…: какая партия и с какого полухода переигрываем. */
export function parseReplayParams(params: QueryParams): { gameId?: string; ply: number } {
  const gameId = first(params.game);
  const ply = Number(first(params.ply));
  return {
    ...(gameId && /^[A-Za-z0-9_-]{1,64}$/.test(gameId) && { gameId }),
    ply: Number.isInteger(ply) && ply >= 0 ? ply : 0,
  };
}

/** Адрес «Переиграть с этого момента»: свои ники, партия и полуход. */
export function replayHref(query: ReportQuery, gameId: string, ply: number): string {
  return `/me/replay?${new URLSearchParams({ ...query, game: gameId, ply: String(ply) })}`;
}

/**
 * Полуход, с которого можно начать: в пределах партии и на вашем ходу
 * (иначе первым ходил бы бот — это уже не «найдите ход лучше»).
 */
export function replayPly(game: Game, color: Color, ply: number): number {
  const last = Math.max(0, game.moves.length - 1);
  const at = Math.min(ply, last);
  const mine = color === 'white' ? 0 : 1;
  return at % 2 === mine ? at : Math.max(mine, at - 1);
}

/**
 * Часы перед полуходом `ply` — как было в партии, секунды; null — у партии нет часов.
 * В `clocks[i]` — остаток сходившего после полухода i.
 */
export function replayClocks(game: Game, ply: number): Record<Color, number> | null {
  const tc = parseTimeControl(game.timeControl);
  if (!tc || !game.clocks || game.clocks.length === 0) return null;
  const at = (i: number) => (i >= 0 ? (game.clocks?.[i] ?? tc.base) : tc.base);
  const mover: Color = ply % 2 === 0 ? 'white' : 'black';
  const other: Color = mover === 'white' ? 'black' : 'white';
  return { [mover]: at(ply - 2), [other]: at(ply - 1) } as Record<Color, number>;
}
