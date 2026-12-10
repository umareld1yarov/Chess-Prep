'use client';

import { useMemo, useState } from 'react';
import { harderStyle, ratingStyle, type Color } from '@chess-prep/engine';
import { BotGame } from '@/components/drill/bot-game';
import { Button } from '@/components/ui/button';

/** Сыграть позицию после основной линии против бота — проверить, получается ли план. */
export function GuideBot({
  moves,
  side,
  rating,
}: {
  moves: readonly string[];
  side: Color;
  /** Рейтинг игрока: бот примерно такой же силы. */
  rating: number;
}) {
  const [open, setOpen] = useState(false);
  const startMoves = useMemo(() => [...moves], [moves]);
  const like = useMemo(() => ratingStyle(rating), [rating]);
  const harder = useMemo(() => harderStyle(rating), [rating]);
  if (!open) {
    return (
      <Button className="w-fit" onClick={() => setOpen(true)}>
        Сыграть с этой позиции против бота
      </Button>
    );
  }
  return (
    <BotGame
      myColor={side}
      opponentName="бот вашей силы"
      generic
      like={like}
      harder={harder}
      startMoves={startMoves}
    />
  );
}
