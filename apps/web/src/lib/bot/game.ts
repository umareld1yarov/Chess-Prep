import { Chess } from 'chess.js';
import {
  BOOK_MAX_PLY,
  bookMoves,
  pickBookMove,
  type BotIntent,
  type Color,
  type MotifType,
  type OpponentBook,
} from '@chess-prep/engine';
import type { BoardMove } from '../analysis/board-input';
import { START_FEN } from '../drill-line';

/** Полуход партии с ботом: чей и откуда ход бота — из его партий или от движка. */
export interface GamePly {
  san: string;
  uci: string;
  fen: string;
  by: 'me' | 'opponent';
  source: 'me' | 'book' | 'engine';
  /** Ход бота от движка: нормальный, ошибка или зевок и какого вида. */
  intent?: BotIntent;
  motif?: MotifType;
  /** Ход бота сделан в цейтноте. */
  inTrouble?: boolean;
}

export type GameResult = {
  winner: 'me' | 'opponent' | 'draw';
  reason: 'mate' | 'stalemate' | 'repetition' | 'material' | 'fifty' | 'resign' | 'time';
};

/** Сделать ход; null — ход невозможен. */
export function gamePly(
  fen: string,
  move: BoardMove | string,
  by: GamePly['by'],
  source: GamePly['source'],
): GamePly | null {
  const chess = new Chess(fen);
  try {
    const played = chess.move(move);
    return { san: played.san, uci: played.lan, fen: chess.fen(), by, source };
  } catch {
    return null;
  }
}

/** Итог по позиции на доске (с повторением — по всей партии); null — партия идёт. */
export function gameResult(
  history: readonly GamePly[],
  myColor: Color,
  /** Ходы до начала игры с ботом (переигрываем партию с середины). */
  startMoves: readonly string[] = [],
): GameResult | null {
  const chess = new Chess();
  for (const san of startMoves) chess.move(san);
  for (const ply of history) chess.move(ply.san);
  if (chess.isCheckmate()) {
    const loser: Color = chess.turn() === 'w' ? 'white' : 'black';
    return { winner: loser === myColor ? 'opponent' : 'me', reason: 'mate' };
  }
  if (chess.isStalemate()) return { winner: 'draw', reason: 'stalemate' };
  if (chess.isThreefoldRepetition()) return { winner: 'draw', reason: 'repetition' };
  if (chess.isInsufficientMaterial()) return { winner: 'draw', reason: 'material' };
  if (chess.isDraw()) return { winner: 'draw', reason: 'fifty' };
  return null;
}

/** Ход соперника из его партий, пока позиция в его книге; null — дальше думает движок. */
export function bookReply(book: OpponentBook, history: readonly GamePly[]): string | null {
  if (history.length >= BOOK_MAX_PLY) return null;
  const fen = history.at(-1)?.fen ?? START_FEN;
  return pickBookMove(bookMoves(book, fen), 'usual', Math.random())?.san ?? null;
}

/** Сколько первых ходов соперник сыграл по своим партиям. */
export const bookPlies = (history: readonly GamePly[]) =>
  history.filter((p) => p.source === 'book').length;

/** Ошибки и зевки бота в партии — показываем после неё. */
export const botErrors = (history: readonly GamePly[]) =>
  history
    .map((ply, index) => ({ ply, index }))
    .filter(({ ply }) => ply.intent === 'mistake' || ply.intent === 'blunder');
