'use client';

import { useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard, type PieceDropHandlerArgs } from 'react-chessboard';
import type { TrainingPosition } from '@chess-prep/engine';
import { AnalysisBoard } from '@/components/analysis/analysis-board';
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
 * Одна позиция: игрок ищет лучший ход. Засчитывается ход, который предложил движок.
 * После ответа доска становится доской анализа: линия движка и свободные ходы.
 */
export function Puzzle({
  position,
  onAnswer,
}: {
  position: TrainingPosition;
  onAnswer: (correct: boolean) => void;
}) {
  const [status, setStatus] = useState<PuzzleStatus>('solving');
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
    finish(move.lan === position.bestUci);
    return move.lan === position.bestUci;
  };

  // id идёт в CSS-селекторы доски: только буквы, цифры и дефис.
  const boardId = `board-${position.id.replace(/[^A-Za-z0-9-]/g, '-')}`;
  const feedback = (
    <PuzzleFeedback position={position} status={status} tried={tried?.san ?? null} />
  );

  if (status !== 'solving') {
    // Верно — на доске уже лучший ход; ошибка — стартовая позиция со стрелками.
    return (
      <AnalysisBoard
        id={boardId}
        startFen={position.fen}
        initial={{ moves: [...position.line], cursor: status === 'correct' ? 1 : 0 }}
        orientation={position.color}
        hintArrows={
          status === 'wrong'
            ? [arrow(position.bestUci, GREEN), ...(tried ? [arrow(tried.uci, RED)] : [])]
            : []
        }
      >
        {feedback}
      </AnalysisBoard>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,450px)_1fr] md:items-start">
      {/* Пустая полоса на месте оценки: доска не прыгает после ответа, оценку не подсказываем. */}
      <div className="flex w-full max-w-[450px] gap-1.5">
        <div className="w-5 shrink-0 rounded-sm bg-stone-200" />
        <div className="aspect-square min-w-0 flex-1">
          <Chessboard
            options={{
              id: boardId,
              position: position.fen,
              boardOrientation: position.color,
              onPieceDrop,
              allowDrawingArrows: false,
            }}
          />
        </div>
      </div>
      <div className="grid gap-3">
        {feedback}
        <Button
          className="w-fit bg-stone-200 text-ink hover:bg-stone-300"
          onClick={() => finish(false)}
        >
          Показать ответ
        </Button>
      </div>
    </div>
  );
}
