import { Chess, type Square } from 'chess.js';
import type { Color } from '@chess-prep/engine';

/** Ход с доски: откуда, куда и (для пешки на последней горизонтали) в какую фигуру. */
export interface BoardMove {
  from: string;
  to: string;
  promotion?: PromotionPiece;
}

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';
export const PROMOTION_PIECES: readonly PromotionPiece[] = ['q', 'r', 'b', 'n'];

export type ResolvedMove =
  /** Такого хода нет — фигура возвращается на место. */
  | { kind: 'illegal' }
  /** Обычный ход: можно делать сразу. */
  | { kind: 'move'; move: BoardMove }
  /** Пешка дошла до последней горизонтали — сначала спросить, в какую фигуру превращать. */
  | { kind: 'promotion'; from: string; to: string; color: Color };

/** Что значит ход `from → to` в позиции `fen`. */
export function resolveMove(fen: string, from: string, to: string): ResolvedMove {
  const chess = new Chess(fen);
  const legal = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to);
  if (legal.length === 0) return { kind: 'illegal' };
  if (legal.some((m) => m.promotion)) {
    return { kind: 'promotion', from, to, color: chess.turn() === 'w' ? 'white' : 'black' };
  }
  return { kind: 'move', move: { from, to } };
}

/** Клетки, куда может пойти фигура с `square`; пусто — там не фигура той стороны, чей ход. */
export function legalTargets(fen: string, square: string): string[] {
  const chess = new Chess(fen);
  const piece = chess.get(square as Square);
  if (!piece || piece.color !== chess.turn()) return [];
  return [...new Set(chess.moves({ square: square as Square, verbose: true }).map((m) => m.to))];
}

/** Сделать ход: SAN, LAN (UCI) и позиция после него; null — ход невозможен. */
export function applyMove(
  fen: string,
  move: BoardMove,
): { san: string; lan: string; fen: string } | null {
  const chess = new Chess(fen);
  try {
    const played = chess.move(move);
    return { san: played.san, lan: played.lan, fen: chess.fen() };
  } catch {
    return null;
  }
}
