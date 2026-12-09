'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { WeekMistake } from '@chess-prep/engine';
import { StaticBoard, type BoardArrow } from '@/components/analysis/static-board';
import { MistakeBoard } from '@/components/report/mistake-list';
import { KIND_LABEL } from '@/components/report/mistake-row';
import { sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurine, figurineText } from '@/lib/figurine';
import { formatDate, TIME_CLASS_LABEL } from '@/lib/format';
import type { ReportQuery } from '@/lib/load-report';
import { MOTIF_HEADLINE, motifSentence } from '@/lib/motif-text';
import { replayHref } from '@/lib/replay-params';
import { cn } from '@/lib/utils';

const BUTTON = 'rounded-lg px-3 py-1.5 text-sm transition-colors';

function arrowsOf({ mistake: m }: WeekMistake): BoardArrow[] {
  const toArrow = (uci: string | null | undefined, color: string): BoardArrow[] =>
    uci ? [{ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color }] : [];
  const played = sanToUci(m.fenBefore, m.san);
  const best = m.evalAfter.best;
  return [...toArrow(best, ARROW_BEST), ...(played !== best ? toArrow(played, ARROW_PLAYED) : [])];
}

/** Самые дорогие ошибки недели: доска, что случилось, «Разобрать» и «Переиграть». */
export function WeekMistakes({ items, query }: { items: WeekMistake[]; query: ReportQuery }) {
  const [open, setOpen] = useState<string | null>(null);
  const key = (w: WeekMistake) => `${w.gameId}-${w.mistake.ply}`;
  const opened = items.find((w) => key(w) === open);
  return (
    <div className="grid gap-4">
      <ol className="grid gap-4 md:grid-cols-3">
        {items.map((w) => {
          const m = w.mistake;
          const move = `${m.moveNumber}${m.color === 'white' ? '.' : '…'} ${m.san}`;
          const what = motifSentence(m.motif, m.san);
          return (
            <li
              key={key(w)}
              className="grid content-start gap-3 rounded-lg border border-stone-200 p-3"
            >
              <div className="w-full max-w-[240px] justify-self-center">
                <StaticBoard
                  id={`week-${key(w)}`.replace(/[^A-Za-z0-9-]/g, '-')}
                  fen={m.fenBefore}
                  orientation={m.color}
                  arrows={arrowsOf(w)}
                />
              </div>
              <div className="grid gap-1">
                <p className="text-sm font-semibold">{MOTIF_HEADLINE[m.motif.type]}</p>
                <p className="text-xs text-muted">
                  <span className={m.kind === 'blunder' ? 'text-loss' : 'text-amber-700'}>
                    {KIND_LABEL[m.kind]}
                  </span>{' '}
                  {figurine(move)} · против {w.opponent},{' '}
                  {TIME_CLASS_LABEL[w.timeClass].toLowerCase()}, {formatDate(w.playedAt)}
                </p>
                <p className="text-sm leading-relaxed text-stone-700">
                  {what && `${figurineText(what)} `}
                  {m.bestSan && (
                    <>
                      Лучше — <span className="font-medium text-win">{figurine(m.bestSan)}</span>{' '}
                      (зелёная стрелка).
                    </>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(open === key(w) ? null : key(w))}
                  aria-expanded={open === key(w)}
                  className={cn(BUTTON, 'border border-stone-200 bg-sheet hover:bg-stone-50')}
                >
                  {open === key(w) ? 'Скрыть' : 'Разобрать'}
                </button>
                <Link
                  href={replayHref(query, w.gameId, m.ply)}
                  className={cn(BUTTON, 'bg-felt text-white hover:bg-felt-dark')}
                >
                  Переиграть с этого момента
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
      {opened && (
        <MistakeBoard
          key={key(opened)}
          mistake={opened.mistake}
          orientation={opened.mistake.color}
        />
      )}
    </div>
  );
}
