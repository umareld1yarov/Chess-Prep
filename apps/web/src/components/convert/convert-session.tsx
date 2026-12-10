'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import type { BotStyle, Color, TimeHabits } from '@chess-prep/engine';
import { BotGame } from '@/components/drill/bot-game';
import { Button } from '@/components/ui/button';
import type { GameResult } from '@/lib/bot/game';
import { moveUrl } from '@/lib/move-url';
import { cn } from '@/lib/utils';

/** Одна позиция «Доведи до победы»: ходы партии до неё и бот силы того соперника. */
export interface ConvertItem {
  id: string;
  color: Color;
  startMoves: string[];
  opponentName: string;
  like: BotStyle;
  harder: BotStyle;
  habits: TimeHabits;
  url: string;
  /** Что было в партии: против кого, какой перевес, что сыграли и чем кончилось. */
  intro: string;
}

const RESULT_TEXT: Record<GameResult['winner'], string> = {
  me: 'Довели до победы.',
  draw: 'Ничья — перевес не довели.',
  opponent: 'Перевес снова ушёл.',
};

/**
 * Сессия «Доведи до победы»: позиции по одной, итог первой попытки в каждой («Начать заново»
 * после итога уже не считается) и в конце — «довели N из M».
 */
export function ConvertSession({ items, back }: { items: ConvertItem[]; back: string }) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<GameResult['winner'][]>([]);
  const current = items[index];
  const done = results.length > index;
  const onResult = useCallback(
    (r: GameResult) => setResults((prev) => (prev.length > index ? prev : [...prev, r.winner])),
    [index],
  );

  if (!current) {
    const won = results.filter((r) => r === 'me').length;
    return (
      <div className="grid gap-3 rounded-xl border border-stone-200 bg-sheet p-5">
        <p className="text-xl font-semibold">
          Довели до победы {won} из {results.length}.
        </p>
        <p className="text-sm text-muted">
          {won === results.length
            ? 'Все выигранные позиции доведены. В партиях — так же: упрощайте, меняйте фигуры, не спешите.'
            : 'Где не получилось — посмотрите разбор после партии: какой ход отдал перевес. Через пару дней попробуйте снова.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            className="w-fit"
            onClick={() => {
              setIndex(0);
              setResults([]);
            }}
          >
            Сыграть ещё раз
          </Button>
          <Link
            href={back}
            className="inline-flex w-fit items-center rounded-lg border border-stone-200 bg-sheet px-4 py-2 text-sm font-medium hover:bg-stone-50"
          >
            К тренировке
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex gap-1" aria-hidden>
        {items.map((it, i) => (
          <span
            key={it.id}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              results[i] === 'me'
                ? 'bg-win'
                : results[i]
                  ? 'bg-loss'
                  : i === index
                    ? 'bg-felt/50'
                    : 'bg-stone-200',
            )}
          />
        ))}
      </div>
      <p className="text-sm text-muted">
        Позиция {index + 1} из {items.length}
      </p>
      <p className="max-w-3xl text-[15px] leading-relaxed">
        {current.intro}{' '}
        <a
          href={moveUrl({ url: current.url, ply: current.startMoves.length })}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-felt underline decoration-felt/40 underline-offset-2 hover:decoration-felt"
        >
          Партия, ход {Math.floor(current.startMoves.length / 2) + 1} ↗
        </a>
      </p>
      <p className="max-w-3xl text-sm text-muted">
        Цель — поставить мат; ничья (пат, повторение) — перевес не доведён. Бот играет силы{' '}
        {current.opponentName}
        {current.like.fromGames ? ' и ошибается так же часто, как он' : ''}.
      </p>
      {done && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3">
          <span className={cn('font-semibold', results[index] === 'me' ? 'text-win' : 'text-loss')}>
            {RESULT_TEXT[results[index] ?? 'opponent']}
          </span>
          <Button className="w-fit" onClick={() => setIndex((i) => i + 1)}>
            {index + 1 < items.length ? 'Следующая позиция' : 'Итог'}
          </Button>
        </div>
      )}
      <BotGame
        key={current.id}
        myColor={current.color}
        opponentName={current.opponentName}
        like={current.like}
        harder={current.harder}
        habits={current.habits}
        startMoves={current.startMoves}
        onResult={onResult}
      />
    </div>
  );
}
