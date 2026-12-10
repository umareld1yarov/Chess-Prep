'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { Chessboard } from 'react-chessboard';
import {
  bookMoves,
  pickBookMove,
  type Color,
  type OpponentBook,
  type PickMode,
} from '@chess-prep/engine';
import { PromotionPicker } from '@/components/analysis/promotion-picker';
import { useBoardInput } from '@/components/analysis/use-board-input';
import type { BoardMove } from '@/lib/analysis/board-input';
import { BOARD_STYLE } from '@/lib/board-style';
import { drillEnd, drillMove, isMyTurn, START_FEN, type DrillPly } from '@/lib/drill-line';
import { drillVoice } from '@/lib/drill-voice';
import { DrillPanel } from './drill-panel';

/** Пауза перед ходом соперника: видно, что сходил он, а не доска сама. */
const OPPONENT_DELAY_MS = 450;
const LAST_MOVE: CSSProperties = { backgroundColor: 'rgba(217, 179, 76, 0.45)' };

/**
 * Прогон дебюта: вы играете своим цветом, соперник отвечает ходами из своих партий
 * с той же частотой (или чаще редкими). Линия кончается, где кончаются его партии.
 */
export function OpeningDrill({
  book,
  myColor,
  opponentName,
  self = false,
}: {
  book: OpponentBook;
  myColor: Color;
  opponentName: string;
  /** «Сыграть против себя»: тексты — «ваши ходы», «вы набрали». */
  self?: boolean;
}) {
  const [history, setHistory] = useState<DrillPly[]>([]);
  const [mode, setMode] = useState<PickMode>('usual');
  const [finished, setFinished] = useState(0);
  const fen = history.at(-1)?.fen ?? START_FEN;
  const end = drillEnd(book, history, myColor);
  const ended = end !== null;
  const myTurn = isMyTurn(history, myColor);

  useEffect(() => {
    if (ended || myTurn) return;
    const timer = setTimeout(() => {
      const move = pickBookMove(bookMoves(book, fen), mode, Math.random());
      const ply = move && drillMove(book, fen, move.san, 'opponent');
      if (ply) setHistory((h) => [...h, ply]);
    }, OPPONENT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [book, fen, mode, ended, myTurn]);

  const play = (move: BoardMove | string) => {
    if (ended || !myTurn) return;
    const ply = drillMove(book, fen, move, 'me');
    if (ply) setHistory((h) => [...h, ply]);
  };
  const input = useBoardInput(fen, play, !ended && myTurn);

  const restart = () => {
    if (ended) setFinished((n) => n + 1);
    setHistory([]);
  };
  // Вернуть свой последний ход (и ответ соперника на него): попробовать другое продолжение.
  const undo = () =>
    setHistory((h) => {
      let n = h.length;
      if (h[n - 1]?.by === 'opponent') n -= 1;
      if (h[n - 1]?.by === 'me') n -= 1;
      return h.slice(0, n);
    });

  const last = history.at(-1);
  const squareStyles: Record<string, CSSProperties> = {
    ...(last && { [last.uci.slice(0, 2)]: LAST_MOVE, [last.uci.slice(2, 4)]: LAST_MOVE }),
    ...input.squareStyles,
  };

  return (
    <div className="@container">
      <div className="grid gap-5 @3xl:grid-cols-[minmax(0,560px)_1fr] @3xl:items-start">
        <div className="relative aspect-square w-full max-w-[560px]">
          <Chessboard
            options={{
              ...BOARD_STYLE,
              id: 'opening-drill',
              position: fen,
              boardOrientation: myColor,
              onPieceDrop: input.onPieceDrop,
              onSquareClick: input.onSquareClick,
              squareStyles,
              allowDrawingArrows: false,
              allowDragging: !ended && myTurn,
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
        <DrillPanel
          history={history}
          end={end}
          myTurn={myTurn}
          options={myTurn && !ended ? bookMoves(book, fen) : []}
          opponentName={opponentName}
          voice={drillVoice(self)}
          mode={mode}
          onMode={setMode}
          onPlay={play}
          onRestart={restart}
          onUndo={undo}
          finished={finished + (ended ? 1 : 0)}
        />
      </div>
    </div>
  );
}
