import { Chess } from 'chess.js';
import type { Color, Game, GamePlayer, GameWinner, TimeClass } from '@chess-prep/engine';
import type { ChessComGame } from './schema';

const TIME_CLASSES: Record<string, TimeClass> = {
  bullet: 'bullet',
  blitz: 'blitz',
  rapid: 'rapid',
  daily: 'correspondence',
};

function winner(g: ChessComGame): GameWinner {
  if (g.white.result === 'win') return 'white';
  if (g.black.result === 'win') return 'black';
  return 'draw';
}

function mapPlayer(p: ChessComGame['white']): GamePlayer {
  return p.rating === undefined
    ? { username: p.username }
    : { username: p.username, rating: p.rating };
}

/** Время на часах из комментариев `[%clk 0:02:59.9]`, секунды; null — не у каждого хода. */
function parseClocks(pgn: string, moves: number): number[] | null {
  const clocks = [...pgn.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map(
    ([, h, m, s]) => Number(h) * 3600 + Number(m) * 60 + Number(s),
  );
  return clocks.length === moves ? clocks : null;
}

function lostOnTime(g: ChessComGame): Color | undefined {
  if (g.white.result === 'timeout') return 'white';
  if (g.black.result === 'timeout') return 'black';
  return undefined;
}

/** Ходы и заголовки из PGN; null — PGN не читается или партия начата не с исходной позиции. */
function parsePgn(pgn: string): { moves: string[]; headers: Record<string, string> } | null {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    return null;
  }
  const headers = chess.getHeaders();
  if (headers.SetUp === '1') return null;
  return { moves: chess.history(), headers };
}

/** Chess.com → единый Game. null — партия не подходит для анализа. */
export function mapChessComGame(g: ChessComGame): Game | null {
  const timeClass = TIME_CLASSES[g.time_class];
  if (g.rules !== 'chess' || !timeClass || !g.pgn) return null;
  const parsed = parsePgn(g.pgn);
  if (!parsed || parsed.moves.length === 0) return null;

  const clocks = parseClocks(g.pgn, parsed.moves.length);
  const flagged = lostOnTime(g);
  const eco = parsed.headers.ECO;
  const name = parsed.headers.ECOUrl ?? g.eco;
  return {
    id: g.uuid ?? g.url.split('/').pop() ?? g.url,
    platform: 'chesscom',
    url: g.url,
    playedAt: g.end_time * 1000,
    timeClass,
    timeControl: g.time_control,
    rated: g.rated,
    white: mapPlayer(g.white),
    black: mapPlayer(g.black),
    winner: winner(g),
    moves: parsed.moves,
    ...(clocks && { clocks }),
    ...(flagged && { lostOnTime: flagged }),
    ...((eco || name) && { opening: { ...(eco && { eco }), ...(name && { name }) } }),
  };
}
