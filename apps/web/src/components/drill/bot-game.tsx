'use client';

import { markPrep } from '@/lib/prep-progress';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CALM_HABITS,
  TYPICAL_HABITS,
  type BotStyle,
  type Color,
  type OpponentBook,
  type TimeHabits,
} from '@chess-prep/engine';
import { AnalysisBoard } from '@/components/analysis/analysis-board';
import { useBoardInput } from '@/components/analysis/use-board-input';
import type { BoardMove } from '@/lib/analysis/board-input';
import { canMate, type TimeControlOption } from '@/lib/bot/clock';
import { gamePly, gameResult, type GamePly, type GameResult } from '@/lib/bot/game';
import { reviewOpening } from '@/lib/bot/opening-review';
import { fenAfter } from '@/lib/analysis/variation';
import { START_FEN } from '@/lib/drill-line';
import { BotBoard } from './bot-board';
import { BotPanel, type BotLevel } from './bot-panel';
import { BotReview } from './bot-review';
import { habitsLine, TimeControlPicker } from './game-clocks';
import { useBotReview } from './use-bot-review';
import { useBotTurn } from './use-bot-turn';
import { useGameClock } from './use-game-clock';

const NO_MOVES: string[] = [];
const OTHER = { white: 'black', black: 'white' } as const satisfies Record<Color, Color>;

/** Часы партии: контроли на выбор, какой по умолчанию и остатки на старте (с середины партии). */
export interface ClockSetup {
  options: TimeControlOption[];
  initial: string | null;
  start?: Record<Color, number>;
}

/**
 * Партия целиком: дебют соперник играет своими ходами из партий, дальше — Stockfish
 * его силы с его частотой ошибок («Как он») или сильнее («Сложнее»). С `startMoves` —
 * продолжение настоящей партии с середины: позиция после этих ходов, книги нет.
 * С часами бот тратит время как он и в цейтноте ошибается так же чаще, как он.
 */
export function BotGame({
  book,
  myColor,
  opponentName,
  self = false,
  generic = false,
  like,
  harder,
  habits = TYPICAL_HABITS,
  clock: setup,
  startMoves = NO_MOVES,
  onResult,
  prepKey,
}: {
  /** Партия с двойником соперника: по концу — отметка «сыграли» в подготовке к нему. */
  prepKey?: string;
  book?: OpponentBook;
  myColor: Color;
  opponentName: string;
  /** «Сыграть против себя»: тексты про бота — «как вы». */
  self?: boolean;
  /** Бот просто вашей силы, не чей-то двойник (дебюты). */
  generic?: boolean;
  like: BotStyle;
  harder: BotStyle;
  habits?: TimeHabits;
  clock?: ClockSetup;
  startMoves?: string[];
  /** Партия кончилась (один раз на партию) — «Доведи до победы» считает итог. */
  onResult?: (result: GameResult) => void;
}) {
  const [history, setHistory] = useState<GamePly[]>([]);
  const [level, setLevel] = useState<BotLevel>('like');
  const [resigned, setResigned] = useState(false);
  const [review, setReview] = useState(false);

  const startFen = useMemo(() => fenAfter(START_FEN, startMoves, startMoves.length), [startMoves]);
  const firstPly = startMoves.length;
  const fen = history.at(-1)?.fen ?? startFen;
  const startTurn: Color = startFen.split(' ')[1] === 'w' ? 'white' : 'black';
  const botColor = OTHER[myColor];

  const [ended, setEnded] = useState(false);
  const clock = useGameClock(setup?.initial ?? null, startTurn, !ended, setup?.start);
  const flag = clock.flag;
  const result = useMemo<GameResult | null>(() => {
    if (resigned) return { winner: 'opponent', reason: 'resign' };
    const byBoard = gameResult(history, myColor, startMoves);
    if (byBoard || !flag) return byBoard;
    if (!canMate(fen, OTHER[flag])) return { winner: 'draw', reason: 'time' };
    return { winner: flag === myColor ? 'opponent' : 'me', reason: 'time' };
  }, [history, myColor, resigned, startMoves, flag, fen]);
  const over = result !== null;
  if (over !== ended) setEnded(over);
  const reported = useRef<GameResult | null>(null);
  useEffect(() => {
    if (!result || reported.current === result) return;
    reported.current = result;
    if (prepKey) markPrep(prepKey, 'game');
    onResult?.(result);
  }, [result, onResult, prepKey]);
  const reviewState = useBotReview(history, myColor, result, startMoves);
  const myTurn = (fen.split(' ')[1] === 'w') === (myColor === 'white');
  const botHabits = level === 'like' ? habits : CALM_HABITS;

  const apply = (ply: GamePly) => {
    setHistory((h) => [...h, ply]);
    clock.press(ply.by === 'me');
  };
  useBotTurn({
    book,
    fen,
    history,
    firstPly,
    waiting: !over && !myTurn,
    style: level === 'like' ? like : harder,
    time:
      clock.tc && clock.state
        ? { tc: clock.tc, left: clock.state.left[botColor] / 1000, habits: botHabits }
        : null,
    onMove: apply,
  });

  const play = (move: BoardMove) => {
    if (over || !myTurn) return;
    const ply = gamePly(fen, move, 'me', 'me');
    if (ply) apply(ply);
  };
  const input = useBoardInput(fen, play, !over && myTurn);

  const restart = () => {
    setHistory([]);
    setResigned(false);
    setReview(false);
    clock.reset();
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
      self={self}
      generic={generic}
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
            self={self}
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

  return (
    <div className="@container grid gap-4">
      {setup && (
        <TimeControlPicker
          options={setup.options}
          value={clock.value}
          onChange={(value) => {
            restart();
            clock.choose(value);
          }}
          locked={history.length > 0 && !over}
          note={habitsLine(botHabits, self ? 'вы' : opponentName, level === 'harder')}
        />
      )}
      <div className="grid gap-5 @3xl:grid-cols-[minmax(0,560px)_1fr] @3xl:items-start">
        <BotBoard
          fen={fen}
          myColor={myColor}
          opponentName={opponentName}
          {...(history.length > 0 && { last: history.at(-1) })}
          input={input}
          clock={clock}
          over={over}
          myTurn={myTurn}
        />
        {panel}
      </div>
    </div>
  );
}
