'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import type { TrainingPosition } from '@chess-prep/engine';
import { AnalysisBoard } from '@/components/analysis/analysis-board';
import { PromotionPicker } from '@/components/analysis/promotion-picker';
import { useBoardInput } from '@/components/analysis/use-board-input';
import { Button } from '@/components/ui/button';
import { applyMove, type BoardMove } from '@/lib/analysis/board-input';
import { checkAlternative, type CheckedAnswer } from '@/lib/analysis/check-answer';
import { legalPrefix } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED, BOARD_STYLE, HINT_SQUARE } from '@/lib/board-style';
import { puzzleHint } from '@/lib/puzzle-hint';
import { useGuest } from '@/lib/training-history';
import { HintButton } from './hint-button';
import { PuzzleFeedback } from './puzzle-feedback';

/**
 * Итог задачи. `unchecked` — ход не совпал с ходом движка, а проверить его Stockfish
 * не успел (слабое устройство, движок не загрузился): ни «верно», ни «неверно».
 */
export type PuzzleResult = 'correct' | 'wrong' | 'unchecked';
export type PuzzleStatus = 'solving' | 'checking' | PuzzleResult;

const GREEN = ARROW_BEST;
const RED = ARROW_PLAYED;
const AMBER = 'rgba(217, 119, 6, 0.75)';
/** Последний ход соперника — мягкая подсветка клеток, как на площадках. */
const LAST_MOVE = { backgroundColor: 'rgba(214, 170, 50, 0.38)' };

/** Подсказка «какой фигурой»: поле фигуры обведено латунью. */

const lastMoveStyles = (uci: string | undefined) =>
  uci ? { [uci.slice(0, 2)]: LAST_MOVE, [uci.slice(2, 4)]: LAST_MOVE } : {};

const arrow = (uci: string, color: string) => ({
  startSquare: uci.slice(0, 2),
  endSquare: uci.slice(2, 4),
  color,
});

/** Продолжение движка до первого невозможного хода (проверка chess.js перед показом). */
function shownLine(position: TrainingPosition): string[] {
  const legal = legalPrefix(position.fen, position.line);
  return legal.length > 0 ? legal : [position.bestSan];
}

/**
 * Одна позиция: игрок ищет лучший ход. Засчитывается ход движка и любой другой,
 * который по проверке Stockfish почти не хуже. После ответа — доска анализа.
 * С подсказкой верный ответ для повторения — как нерешённый: позиция вернётся в конце тренировки и завтра.
 */

export function Puzzle({
  position,
  onAnswer,
  prompt,
}: {
  position: TrainingPosition;
  onAnswer: (result: PuzzleResult) => void;
  prompt?: string;
}) {
  const [status, setStatus] = useState<PuzzleStatus>('solving');
  const [tried, setTried] = useState<{ san: string; uci: string; fen: string } | null>(null);
  const [checked, setChecked] = useState<CheckedAnswer | null>(null);
  const hint = useMemo(() => puzzleHint(position), [position]);
  const guest = useGuest();
  const [hintStep, setHintStep] = useState<0 | 1 | 2>(0);
  // Проверка хода асинхронная: ступень подсказки читаем в момент ответа, а не из замыкания.
  const hinted = useRef(false);
  // Проверка идёт асинхронно: если позицию уже сменили, её результат не нужен.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const finish = (result: PuzzleResult) => {
    setStatus(result);
    onAnswer(hinted.current && result === 'correct' ? 'wrong' : result);
  };

  // Невозможный ход сюда не доходит: фигура вернётся на место, попытка не тратится.
  const onMove = (boardMove: BoardMove) => {
    const move = applyMove(position.fen, boardMove);
    if (status !== 'solving' || !move) return;
    setTried({ san: move.san, uci: move.lan, fen: move.fen });
    if (move.lan === position.bestUci) {
      finish('correct');
    } else if (move.san === position.playedSan) {
      finish('wrong'); // Ход из партии и был ошибкой — проверять нечего.
    } else {
      setStatus('checking');
      void checkAlternative(position.fen, position.bestUci, move.lan, position.color).then(
        (result) => {
          if (!mounted.current) return;
          setChecked(result);
          if (!result) finish('unchecked');
          else finish(result.verdict.kind === 'good' ? 'correct' : 'wrong');
        },
      );
    }
  };
  const input = useBoardInput(position.fen, onMove, status === 'solving');

  // id идёт в CSS-селекторы доски: только буквы, цифры и дефис.
  const boardId = `board-${position.id.replace(/[^A-Za-z0-9-]/g, '-')}`;
  const feedback = (
    <PuzzleFeedback
      position={position}
      status={status}
      tried={tried?.san ?? null}
      checked={checked}
      {...(prompt && { prompt })}
    />
  );
  const onHint = (step: 1 | 2) => {
    hinted.current = true;
    setHintStep(step);
  };

  if (status === 'correct' || status === 'wrong' || status === 'unchecked') {
    const exact = tried?.uci === position.bestUci;
    // Ход движка — он уже на доске; иначе стартовая позиция: зелёная — лучший ход, рядом ваш.
    const triedArrow = tried && !exact ? [arrow(tried.uci, status === 'wrong' ? RED : AMBER)] : [];
    return (
      <AnalysisBoard
        id={boardId}
        startFen={position.fen}
        initial={{ moves: shownLine(position), cursor: exact ? 1 : 0 }}
        orientation={position.color}
        hintArrows={exact ? [] : [arrow(position.bestUci, GREEN), ...triedArrow]}
      >
        {feedback}
        {hintStep > 0 && status === 'correct' && (
          <p className="text-sm text-amber-800">
            Решено с подсказкой —{' '}
            {guest ? 'засчитано как нерешённая' : 'позиция вернётся в конце и завтра'}.
          </p>
        )}
      </AnalysisBoard>
    );
  }

  return (
    <div className="@container">
      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,520px)_1fr] @3xl:items-start">
        {/* Пустая полоса на месте оценки: доска не прыгает после ответа, оценку не подсказываем. */}
        <div className="flex w-full max-w-[520px] gap-1.5">
          <div className="w-5 shrink-0 rounded-sm bg-stone-100" />
          <div className="relative aspect-square min-w-0 flex-1">
            <Chessboard
              options={{
                ...BOARD_STYLE,
                id: boardId,
                position: status === 'checking' && tried ? tried.fen : position.fen,
                boardOrientation: position.color,
                onPieceDrop: input.onPieceDrop,
                onSquareClick: input.onSquareClick,
                squareStyles:
                  status === 'solving'
                    ? {
                        ...lastMoveStyles(position.lastMove),
                        ...(hint && hintStep === 2 && { [hint.from]: HINT_SQUARE }),
                        ...input.squareStyles,
                      }
                    : input.squareStyles,
                allowDrawingArrows: false,
                allowDragging: status === 'solving',
              }}
            />
            {input.promotion && (
              <PromotionPicker
                color={input.promotion.color}
                onChoose={input.choosePromotion}
                onCancel={input.cancelPromotion}
              />
            )}
          </div>
        </div>
        <div className="grid gap-3">
          {feedback}
          {status === 'solving' && hint && (
            <HintButton hint={hint} step={hintStep} onStep={onHint} />
          )}
          {status === 'solving' && (
            <Button
              className="w-fit border border-stone-200 bg-sheet text-ink hover:bg-stone-50"
              onClick={() => finish('wrong')}
            >
              Показать ответ
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
