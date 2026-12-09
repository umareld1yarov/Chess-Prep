'use client';

import { useEffect, useRef } from 'react';
import {
  inTimeTrouble,
  thinkSeconds,
  troubledStyle,
  type BotStyle,
  type OpponentBook,
  type TimeControl,
  type TimeHabits,
} from '@chess-prep/engine';
import type { BoardMove, PromotionPiece } from '@/lib/analysis/board-input';
import { BrowserEngine } from '@/lib/analysis/browser-engine';
import { BOT_MULTI_PV, botMove } from '@/lib/bot/bot-move';
import { bookReply, gamePly, type GamePly } from '@/lib/bot/game';

/** Без часов бот не отвечает быстрее: мгновенный ход выглядит неживым. */
const MIN_THINK_MS = 600;

const toBoardMove = (uci: string): BoardMove => {
  const promotion = uci[4] as PromotionPiece | undefined;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), ...(promotion && { promotion }) };
};

/** Часы бота на начало его хода: контроль, остаток в секундах и его привычки со временем. */
export interface BotTime {
  tc: TimeControl;
  left: number;
  habits: TimeHabits;
}

/**
 * Ход бота, когда его очередь: из его книги или от движка. С часами думает как человек
 * (`thinkSeconds`), а в цейтноте ошибается чаще — во столько раз, сколько в его партиях.
 */
export function useBotTurn(input: {
  book?: OpponentBook;
  fen: string;
  history: GamePly[];
  firstPly: number;
  waiting: boolean;
  style: BotStyle;
  time: BotTime | null;
  onMove: (ply: GamePly) => void;
}) {
  const { book, fen, history, firstPly, waiting, style, time } = input;
  const engine = useRef<BrowserEngine | null>(null);
  useEffect(() => () => engine.current?.quit(), []);
  const onMove = useRef(input.onMove);
  onMove.current = input.onMove;

  useEffect(() => {
    if (!waiting) return;
    let cancelled = false;
    const started = Date.now();
    const ply = firstPly + history.length;
    const troubled = time !== null && inTimeTrouble(time.tc, time.left);
    const moveStyle = troubled ? troubledStyle(style, time.habits) : style;
    const think = async (): Promise<GamePly | null> => {
      const san = book && bookReply(book, history);
      if (san) return gamePly(fen, san, 'opponent', 'book');
      engine.current ??= new BrowserEngine(BOT_MULTI_PV);
      const move = await botMove(engine.current, fen, ply, moveStyle);
      const next = move && gamePly(fen, toBoardMove(move.uci), 'opponent', 'engine');
      return next && { ...next, intent: move.intent, ...(move.motif && { motif: move.motif }) };
    };
    void think().then(async (next) => {
      const planned = time
        ? thinkSeconds({
            tc: time.tc,
            left: time.left,
            moveNumber: Math.floor(ply / 2) + 1,
            book: next?.source === 'book',
            habits: time.habits,
            random: Math.random,
          }) * 1000
        : MIN_THINK_MS;
      await new Promise((r) => setTimeout(r, Math.max(0, planned - (Date.now() - started))));
      if (!cancelled && next) onMove.current(troubled ? { ...next, inTrouble: true } : next);
    });
    return () => {
      cancelled = true;
    };
    // time не в зависимостях: остаток на часах нужен на начало хода, а меняется он только с ходом.
  }, [book, fen, firstPly, history, waiting, style]);
}
