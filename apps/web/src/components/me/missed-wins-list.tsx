'use client';

import { useState } from 'react';
import type { Color, MissedWin, MoveEval } from '@chess-prep/engine';
import { moveUrl } from '@/components/report/mistake-row';
import { MistakeBoard } from '@/components/report/mistake-list';
import { figurine } from '@/lib/figurine';
import { formatDate } from '@/lib/format';
import { MOTIF_HEADLINE } from '@/lib/motif-text';
import type { Perspective } from '@/lib/perspective';
import { MiniBoard } from './mini-board';

/** Перевес с точки зрения игрока: «+4,2» или «мат в 3». */
export function advantage(e: MoveEval, color: Color): string {
  if (e.mate !== undefined) return `мат в ${Math.abs(e.mate)}`;
  const pawns = ((e.cp ?? 0) * (color === 'white' ? 1 : -1)) / 100;
  return `+${pawns.toFixed(1).replace('.', ',')}`;
}

const title = (w: MissedWin, p: Perspective) =>
  w.lostOnTime
    ? `${p === 'self' ? 'Проиграли' : 'Проиграл'} по времени в выигранной позиции`
    : w.result === 'draw'
      ? 'Ничья в выигранной позиции'
      : 'Поражение в выигранной позиции';

const keyOf = (w: MissedWin) => `${w.gameId}-${w.peakMoveNumber}`;

function Row({
  w,
  open,
  onToggle,
  perspective,
}: {
  w: MissedWin;
  open: boolean;
  onToggle: () => void;
  perspective: Perspective;
}) {
  const t = w.turning;
  return (
    <li>
      <div className="flex items-center gap-3">
        <MiniBoard fen={t?.fenBefore ?? w.peakFen} orientation={w.color} />
        <span className="grid min-w-0 gap-0.5">
          <span className="text-sm font-medium">{title(w, perspective)}</span>
          <span className="text-xs text-muted">
            {w.peak.mate !== undefined ? 'Был' : 'Перевес'} {advantage(w.peak, w.color)} на{' '}
            {w.peakMoveNumber}-м ходу,{' '}
            <a
              href={moveUrl({ url: w.url, ply: t?.ply ?? 0 })}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-stone-300 underline-offset-2 hover:text-ink"
            >
              {formatDate(w.playedAt)}
            </a>
          </span>
          {t && (
            <span className="text-xs text-stone-700">
              Перевес ушёл: {figurine(`${t.moveNumber}${t.color === 'white' ? '.' : '…'} ${t.san}`)}{' '}
              — {MOTIF_HEADLINE[t.motif.type].toLowerCase()}
            </span>
          )}
        </span>
        {t && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className="ml-auto shrink-0 rounded bg-stone-200 px-2 py-0.5 text-xs hover:bg-stone-300"
          >
            {open ? 'Скрыть' : 'Разобрать'}
          </button>
        )}
      </div>
      {open && t && <MistakeBoard mistake={t} />}
    </li>
  );
}

/** Упущенные победы с кнопкой «Разобрать»: открыта одна доска — движок на странице один. */
export function MissedWinsList({
  wins,
  perspective,
}: {
  wins: MissedWin[];
  perspective: Perspective;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ol className="grid gap-2">
      {wins.map((w) => {
        const key = keyOf(w);
        return (
          <Row
            key={key}
            w={w}
            open={open === key}
            onToggle={() => setOpen(open === key ? null : key)}
            perspective={perspective}
          />
        );
      })}
    </ol>
  );
}
