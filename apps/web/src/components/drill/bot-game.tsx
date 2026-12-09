'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Chessboard } from 'react-chessboard';
import type { BotStyle, Color, OpponentBook } from '@chess-prep/engine';
import { AnalysisBoard } from '@/components/analysis/analysis-board';
import { PromotionPicker } from '@/components/analysis/promotion-picker';
import { useBoardInput } from '@/components/analysis/use-board-input';
import { BrowserEngine } from '@/lib/analysis/browser-engine';
import type { BoardMove, PromotionPiece } from '@/lib/analysis/board-input';
import { BOARD_STYLE } from '@/lib/board-style';
import { BOT_MULTI_PV, botMove } from '@/lib/bot/bot-move';
import { bookReply, gamePly, gameResult, type GamePly, type GameResult } from '@/lib/bot/game';
import { reviewOpening } from '@/lib/bot/opening-review';
import { fenAfter } from '@/lib/analysis/variation';
import { START_FEN } from '@/lib/drill-line';
import { BotPanel, type BotLevel } from './bot-panel';
import { BotReview } from './bot-review';
import { useBotReview } from './use-bot-review';

/** Бот не отвечает быстрее: мгновенный ход выглядит неживым. */
const MIN_THINK_MS = 600;
const LAST_MOVE: CSSProperties = { backgroundColor: 'rgba(217, 179, 76, 0.45)' };

const toBoardMove = (uci: string): BoardMove => {
  const promotion = uci[4] as PromotionPiece | undefined;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), ...(promotion && { promotion }) };
};

const NO_MOVES: string[] = [];

/**
 * Партия целиком: дебют соперник играет своими ходами из партий, дальше — Stockfish
 * его силы с его частотой ошибок («Как он») или сильнее («Сложнее»). С `startMoves` —
 * продолжение настоящей партии с середины: позиция после этих ходов, книги нет.
 */
export function BotGame({
  book,
  myColor,
  opponentName,
  like,
  harder,
  startMoves = NO_MOVES,
}: {
  book?: OpponentBook;
  myColor: Color;
  opponentName: string;
  like: BotStyle;
  harder: BotStyle;
  startMoves?: string[];
}) {
  const [history, setHistory] = useState<GamePly[]>([]);
  const [level, setLevel] = useState<BotLevel>('like');
  const [resigned, setResigned] = useState(false);
  const [review, setReview] = useState(false);
  const engine = useRef<BrowserEngine | null>(null);
  useEffect(() => () => engine.current?.quit(), []);

  const startFen = useMemo(() => fenAfter(START_FEN, startMoves, startMoves.length), [startMoves]);
  const firstPly = startMoves.length;
  const fen = history.at(-1)?.fen ?? startFen;
  // Один объект на позицию: от него зависит запуск разбора после партии.
  const result = useMemo<GameResult | null>(
    () =>
      resigned
        ? { winner: 'opponent', reason: 'resign' }
        : gameResult(history, myColor, startMoves),
    [history, myColor, resigned, startMoves],
  );
  const reviewState = useBotReview(history, myColor, result, startMoves);
  const over = result !== null;
  const myTurn = (fen.split(' ')[1] === 'w') === (myColor === 'white');
  const style = level === 'like' ? like : harder;

  useEffect(() => {
    if (over || myTurn) return;
    let cancelled = false;
    const started = Date.now();
    const think = async (): Promise<GamePly | null> => {
      const san = book && bookReply(book, history);
      if (san) return gamePly(fen, san, 'opponent', 'book');
      engine.current ??= new BrowserEngine(BOT_MULTI_PV);
      const move = await botMove(engine.current, fen, firstPly + history.length, style);
      const ply = move && gamePly(fen, toBoardMove(move.uci), 'opponent', 'engine');
      return ply && { ...ply, intent: move.intent, ...(move.motif && { motif: move.motif }) };
    };
    void think().then(async (ply) => {
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_THINK_MS - (Date.now() - started))));
      if (!cancelled && ply) setHistory((h) => [...h, ply]);
    });
    return () => {
      cancelled = true;
    };
  }, [book, fen, firstPly, history, over, myTurn, style]);

  const play = (move: BoardMove) => {
    if (over || !myTurn) return;
    const ply = gamePly(fen, move, 'me', 'me');
    if (ply) setHistory((h) => [...h, ply]);
  };
  const input = useBoardInput(fen, play, !over && myTurn);

  const restart = () => {
    setHistory([]);
    setResigned(false);
    setReview(false);
  };
  const panel = (
    <BotPanel
      history={history}
      result={result}
      myTurn={myTurn}
      level={level}
      onLevel={setLevel}
      like={like}
      opponentName={opponentName}
      onResign={() => setResigned(true)}
      onRestart={restart}
      review={review}
      onReview={() => setReview((r) => !r)}
      after={
        reviewState && (
          <BotReview
            history={history}
            like={like}
            {...(book && { opening: reviewOpening(book, history) })}
            state={reviewState}
            firstPly={firstPly}
          />
        )
      }
      {...(firstPly > 0 && { firstPly })}
    />
  );

  if (over && review) {
    return (
      <AnalysisBoard
        id="bot-game-review"
        startFen={START_FEN}
        initial={{
          moves: [...startMoves, ...history.map((p) => p.san)],
          cursor: firstPly + history.length,
        }}
        orientation={myColor}
      >
        {panel}
      </AnalysisBoard>
    );
  }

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
              id: 'bot-game',
              position: fen,
              boardOrientation: myColor,
              onPieceDrop: input.onPieceDrop,
              onSquareClick: input.onSquareClick,
              squareStyles,
              allowDrawingArrows: false,
              allowDragging: !over && myTurn,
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
        {panel}
      </div>
    </div>
  );
}
