'use client';

import type { CSSProperties } from 'react';
import { Chessboard } from 'react-chessboard';
import { inTimeTrouble, type Color } from '@chess-prep/engine';
import { PromotionPicker } from '@/components/analysis/promotion-picker';
import type { useBoardInput } from '@/components/analysis/use-board-input';
import { BOARD_STYLE } from '@/lib/board-style';
import { remaining } from '@/lib/bot/clock';
import type { GamePly } from '@/lib/bot/game';
import { ClockFace } from './game-clocks';
import type { GameClock } from './use-game-clock';

const LAST_MOVE: CSSProperties = { backgroundColor: 'rgba(217, 179, 76, 0.45)' };

/** Доска партии с ботом: его часы сверху, ваши снизу (если играем с часами). */
export function BotBoard({
  fen,
  myColor,
  opponentName,
  last,
  input,
  clock,
  over,
  myTurn,
}: {
  fen: string;
  myColor: Color;
  opponentName: string;
  last?: GamePly;
  input: ReturnType<typeof useBoardInput>;
  clock: GameClock;
  over: boolean;
  myTurn: boolean;
}) {
  const squareStyles: Record<string, CSSProperties> = {
    ...(last && { [last.uci.slice(0, 2)]: LAST_MOVE, [last.uci.slice(2, 4)]: LAST_MOVE }),
    ...input.squareStyles,
  };
  const { state, tc, now } = clock;
  const face = (color: Color, name: string) => {
    if (!state || !tc) return null;
    const ms = remaining(state, color, now);
    return (
      <ClockFace
        name={name}
        ms={ms}
        running={!over && state.since !== null && state.turn === color}
        low={inTimeTrouble(tc, ms / 1000)}
      />
    );
  };
  return (
    <div className="grid w-full max-w-[560px] gap-2">
      {face(myColor === 'white' ? 'black' : 'white', opponentName)}
      <div className="relative aspect-square w-full">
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
      {face(myColor, 'Вы')}
    </div>
  );
}
