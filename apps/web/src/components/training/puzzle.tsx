'use client';

import { useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard, type PieceDropHandlerArgs } from 'react-chessboard';
import type { TrainingPosition } from '@chess-prep/engine';
import { Button } from '@/components/ui/button';
import { PuzzleFeedback } from './puzzle-feedback';

export type PuzzleStatus = 'solving' | 'correct' | 'wrong';

const GREEN = 'rgba(22, 163, 74, 0.8)';
const RED = 'rgba(220, 38, 38, 0.7)';

const arrow = (uci: string, color: string) => ({
  startSquare: uci.slice(0, 2),
  endSquare: uci.slice(2, 4),
  color,
});

/**
 * Одна позиция: игрок ищет лучший ход. Засчитывается ход, который предложил движок;
 * после ответа видно и его, и ход из партии.
 */
export function Puzzle({
  position,
  onAnswer,
}: {
  position: TrainingPosition;
  onAnswer: (correct: boolean) => void;
}) {
  const [status, setStatus] = useState<PuzzleStatus>('solving');
  const [fen, setFen] = useState(position.fen);
  const [tried, setTried] = useState<{ san: string; uci: string } | null>(null);

  const finish = (correct: boolean) => {
    setStatus(correct ? 'correct' : 'wrong');
    onAnswer(correct);
  };

  const onPieceDrop = ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) => {
    if (status !== 'solving' || !targetSquare) return false;
    const chess = new Chess(position.fen);
    let move;
    try {
      move = chess.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
    } catch {
      return false; // Невозможный ход — фигура вернётся на место, попытка не тратится.
    }
    setTried({ san: move.san, uci: move.lan });
    if (move.lan === position.bestUci) {
      setFen(chess.fen());
      finish(true);
      return true;
    }
    finish(false);
    return false;
  };

  const arrows =
    status === 'wrong'
      ? [arrow(position.bestUci, GREEN), ...(tried ? [arrow(tried.uci, RED)] : [])]
      : [];

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,420px)_1fr] md:items-start">
      <div className="aspect-square w-full max-w-[420px]">
        <Chessboard
          options={{
            id: position.id,
            position: fen,
            boardOrientation: position.color,
            onPieceDrop,
            arrows,
            allowDrawingArrows: false,
            allowDragging: status === 'solving',
          }}
        />
      </div>
      <div className="grid gap-3">
        <PuzzleFeedback position={position} status={status} tried={tried?.san ?? null} />
        {status === 'solving' && (
          <Button
            className="w-fit bg-stone-200 text-ink hover:bg-stone-300"
            onClick={() => finish(false)}
          >
            Показать ответ
          </Button>
        )}
      </div>
    </div>
  );
}
