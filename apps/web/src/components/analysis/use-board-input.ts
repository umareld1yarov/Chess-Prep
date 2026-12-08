'use client';

import { useState, type CSSProperties } from 'react';
import type { PieceDropHandlerArgs, SquareHandlerArgs } from 'react-chessboard';
import {
  legalTargets,
  resolveMove,
  type BoardMove,
  type PromotionPiece,
  type ResolvedMove,
} from '@/lib/analysis/board-input';

type PendingPromotion = Extract<ResolvedMove, { kind: 'promotion' }>;

const SELECTED: CSSProperties = { boxShadow: 'inset 0 0 0 4px rgba(176, 138, 62, 0.85)' };
const TARGET: CSSProperties = {
  background: 'radial-gradient(circle, rgba(29, 36, 33, 0.28) 22%, transparent 24%)',
};

/**
 * Ход на доске перетаскиванием или двумя щелчками (фигура → клетка), с выбором фигуры
 * при превращении. Выбор живёт только в своей позиции: новая позиция его сбрасывает.
 */
export function useBoardInput(fen: string, onMove: (move: BoardMove) => void, enabled = true) {
  const [selection, setSelection] = useState<{ fen: string; square: string } | null>(null);
  const [pending, setPending] = useState<{ fen: string; promotion: PendingPromotion } | null>(null);
  const selected = enabled && selection?.fen === fen ? selection.square : null;
  const promotion = enabled && pending?.fen === fen ? pending.promotion : null;

  const attempt = (from: string, to: string): boolean => {
    const resolved = resolveMove(fen, from, to);
    if (resolved.kind === 'illegal') return false;
    setSelection(null);
    if (resolved.kind === 'promotion') setPending({ fen, promotion: resolved });
    else onMove(resolved.move);
    return true;
  };

  const onPieceDrop = ({ sourceSquare, targetSquare }: PieceDropHandlerArgs): boolean => {
    if (!enabled || !targetSquare || promotion) return false;
    return attempt(sourceSquare, targetSquare);
  };

  const onSquareClick = ({ square }: SquareHandlerArgs): void => {
    if (!enabled || promotion) return;
    if (selected && selected !== square && attempt(selected, square)) return;
    const own = selected !== square && legalTargets(fen, square).length > 0;
    setSelection(own ? { fen, square } : null);
  };

  const squareStyles: Record<string, CSSProperties> = {};
  if (selected) {
    for (const target of legalTargets(fen, selected)) squareStyles[target] = TARGET;
    squareStyles[selected] = SELECTED;
  }

  return {
    onPieceDrop,
    onSquareClick,
    squareStyles,
    promotion,
    choosePromotion: (piece: PromotionPiece) => {
      if (!promotion) return;
      setPending(null);
      onMove({ from: promotion.from, to: promotion.to, promotion: piece });
    },
    cancelPromotion: () => setPending(null),
  };
}
