'use client';

import { useState } from 'react';
import type { KeyMoment, LastGameReview, MotifGroup } from '@chess-prep/engine';
import { MistakeBoard } from '@/components/report/mistake-list';
import type { ReportQuery } from '@/lib/load-report';
import { cn } from '@/lib/utils';
import { GameCurveChart } from './game-curve';
import { Moment } from './last-game-moment';

/** Номер хода момента: «ход 9». */
const moveOf = (m: KeyMoment) => Math.floor(m.mistake.ply / 2) + 1;

/**
 * Ход партии графиком и 2–3 ключевых момента: номера на графике и над доской переключают
 * одну доску с текстом; «Разобрать» открывает доску анализа под ней.
 */
/**
 * Какой момент открыть первым: тот, что решил партию (ход из итога), иначе самая дорогая
 * своя ошибка. Номера остаются по ходу партии.
 */
function firstMoment(moments: KeyMoment[], focusPly?: number): number {
  const focus = moments.findIndex((m) => m.mistake.ply === focusPly);
  if (focus >= 0) return focus;
  let best = -1;
  for (const [i, m] of moments.entries()) {
    if (m.kind === 'punished') continue;
    if (best < 0 || m.mistake.loss > (moments[best]?.mistake.loss ?? 0)) best = i;
  }
  return Math.max(0, best);
}

export function LastGameMoments({
  game,
  query,
  habit = null,
  trainHref,
  focusPly,
}: {
  game: LastGameReview;
  query: ReportQuery;
  /** Главная привычка недели: такие моменты помечаем и ведём в тренировку темы. */
  habit?: MotifGroup | null;
  trainHref?: string;
  /** Ход, который решил партию: его момент открываем первым. */
  focusPly?: number;
}) {
  const moments = game.moments;
  const [selected, setSelected] = useState(() => firstMoment(moments, focusPly));
  const [open, setOpen] = useState(false);
  const moment = moments[selected] ?? moments[0];
  const select = (i: number) => {
    setSelected(i);
    setOpen(false);
  };
  const badges = moments.map((m, i) => ({
    ply: m.mistake.ply,
    label: String(i + 1),
    good: m.kind === 'punished',
    active: i === selected,
  }));
  return (
    <div className="grid gap-4">
      {game.curve && (
        <GameCurveChart
          curve={game.curve}
          id={game.gameId}
          badges={badges}
          onBadge={(ply) =>
            select(
              Math.max(
                0,
                moments.findIndex((m) => m.mistake.ply === ply),
              ),
            )
          }
        />
      )}
      {moment && (
        <>
          {moments.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Ключевые моменты">
              {moments.map((m, i) => (
                <button
                  key={m.ply}
                  type="button"
                  onClick={() => select(i)}
                  aria-pressed={i === selected}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm transition-colors',
                    i === selected
                      ? 'border-ink bg-stone-50 font-medium text-ink'
                      : 'border-stone-200 text-stone-700 hover:bg-stone-50',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold text-white',
                      m.kind === 'punished' ? 'bg-win' : 'bg-loss',
                    )}
                  >
                    {i + 1}
                  </span>
                  ход {moveOf(m)}
                </button>
              ))}
            </div>
          )}
          <Moment
            key={moment.ply}
            moment={moment}
            game={game}
            query={query}
            habit={habit}
            open={open}
            onToggle={() => setOpen(!open)}
            {...(trainHref && { trainHref })}
          />
          {open && (
            <MistakeBoard
              key={`board-${moment.ply}`}
              mistake={moment.mistake}
              orientation={game.color}
            />
          )}
        </>
      )}
    </div>
  );
}
