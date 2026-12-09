'use client';

import { useEffect, useState } from 'react';
import type { Color } from '@chess-prep/engine';
import { analyzeMoves } from '@/lib/analysis/game-analysis';
import type { GamePly, GameResult } from '@/lib/bot/game';
import { reviewFromEvals } from '@/lib/bot/review';
import type { ReviewState } from './bot-review';

const NO_MOVES: readonly string[] = [];

/**
 * Когда партия закончилась — разбор Stockfish'ем в браузере. Результат привязан к этой
 * партии (`history`): новая партия начинает с чистого листа. null — партия ещё идёт.
 */
export function useBotReview(
  history: GamePly[],
  myColor: Color,
  result: GameResult | null,
  /** Ходы партии до начала игры с ботом: их тоже разбираем, но ошибки считаем только после. */
  startMoves: readonly string[] = NO_MOVES,
): ReviewState | null {
  const [done, setDone] = useState<{ history: GamePly[]; state: ReviewState } | null>(null);

  useEffect(() => {
    if (!result || history.length === 0) return;
    const controller = new AbortController();
    const now = Date.now();
    analyzeMoves([...startMoves, ...history.map((p) => p.san)], controller.signal)
      .then((evals) =>
        setDone({
          history,
          state: {
            status: 'done',
            ...reviewFromEvals(history, myColor, result, evals, now, startMoves),
          },
        }),
      )
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        console.error('Разбор партии с ботом не удался:', err);
        setDone({ history, state: { status: 'failed' } });
      });
    return () => controller.abort();
  }, [history, myColor, result, startMoves]);

  if (!result) return null;
  return done?.history === history ? done.state : { status: 'running' };
}
