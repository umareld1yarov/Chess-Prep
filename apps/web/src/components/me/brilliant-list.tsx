'use client';

import { useState } from 'react';
import type { BrilliantMove } from '@chess-prep/engine';
import { AnalysisBoard } from '@/components/analysis/analysis-board';
import { moveUrl } from '@/components/report/mistake-row';
import { legalPrefix, sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurine } from '@/lib/figurine';
import { formatDate } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { MiniBoard } from './mini-board';

/** Кого отдали (винительный падеж). */
const PIECE: Record<string, string> = {
  p: 'пешку',
  n: 'коня',
  b: 'слона',
  r: 'ладью',
  q: 'ферзя',
};

const keyOf = (b: BrilliantMove) => `${b.gameId}-${b.ply}`;
const isMissed = (b: BrilliantMove) => b.playedSan !== undefined;
const moveText = (b: BrilliantMove, san: string) =>
  figurine(`${b.moveNumber}${b.color === 'white' ? '.' : '…'} ${san}`);
const arrow = (uci: string, color: string) => ({
  startSquare: uci.slice(0, 2),
  endSquare: uci.slice(2, 4),
  color,
});

/** Позиция перед жертвой на доске анализа: зелёная — жертва, красная — что сыграно вместо. */
function SacrificeBoard({ b, perspective }: { b: BrilliantMove; perspective: Perspective }) {
  const sacrifice = sanToUci(b.fenBefore, b.san);
  const played = b.playedSan && sanToUci(b.fenBefore, b.playedSan);
  const piece = PIECE[b.piece] ?? 'фигуру';
  const self = perspective === 'self';
  return (
    <div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
      <AnalysisBoard
        id={`sacrifice-${keyOf(b).replace(/[^A-Za-z0-9-]/g, '-')}`}
        startFen={b.fenBefore}
        initial={{ moves: legalPrefix(b.fenBefore, b.line), cursor: 0 }}
        orientation={b.color}
        hintArrows={[
          ...(sacrifice ? [arrow(sacrifice, ARROW_BEST)] : []),
          ...(played ? [arrow(played, ARROW_PLAYED)] : []),
        ]}
      >
        <p className="text-sm">
          {isMissed(b) ? (
            <>
              В партии {self ? 'вы сыграли' : 'он сыграл'}{' '}
              <span className="font-semibold">{figurine(b.playedSan ?? '')}</span>, а можно было
              отдать {piece}: <span className="font-semibold text-win">{figurine(b.san)}</span>{' '}
              (зелёная стрелка).
            </>
          ) : (
            <>
              Здесь {self ? 'вы отдали' : 'он отдал'} {piece} ходом{' '}
              <span className="font-semibold text-win">{figurine(b.san)}</span> и{' '}
              {self ? 'получили' : 'получил'} перевес.
            </>
          )}{' '}
          Листайте ходы стрелками, чтобы увидеть, почему жертва работает, или двигайте фигуры сами.
        </p>
      </AnalysisBoard>
    </div>
  );
}

function Row({
  b,
  open,
  onToggle,
  perspective,
}: {
  b: BrilliantMove;
  open: boolean;
  onToggle: () => void;
  perspective: Perspective;
}) {
  const missed = isMissed(b);
  return (
    <li>
      <div className="flex items-center gap-3">
        <MiniBoard fen={b.fenBefore} orientation={b.color} />
        <span className="grid min-w-0 gap-0.5">
          <span className="text-sm font-medium">
            {missed ? 'Можно было ' : ''}
            {moveText(b, b.san)}
            {missed ? '' : '!!'} — {missed ? 'отдать' : perspective === 'self' ? 'отдали' : 'отдал'}{' '}
            {PIECE[b.piece] ?? 'фигуру'}
          </span>
          <span className="text-xs text-muted">
            {missed && b.playedSan && <>Сыграно {figurine(b.playedSan)}, </>}
            <a
              href={moveUrl(b)}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-stone-300 underline-offset-2 hover:text-ink"
            >
              {formatDate(b.playedAt)}
            </a>
          </span>
        </span>
        <span className="ml-auto flex shrink-0 flex-col items-end gap-1">
          <span className={`text-sm font-medium ${missed ? 'text-muted' : 'text-win'}`}>
            {missed ? 'Упущено' : 'Блестяще'}
          </span>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className="rounded bg-stone-200 px-2 py-0.5 text-xs hover:bg-stone-300"
          >
            {open ? 'Скрыть' : 'Разобрать'}
          </button>
        </span>
      </div>
      {open && <SacrificeBoard b={b} perspective={perspective} />}
    </li>
  );
}

/** Жертвы с кнопкой «Разобрать»: открыта одна доска — движок на странице один. */
export function BrilliantList({
  moves,
  perspective,
}: {
  moves: BrilliantMove[];
  perspective: Perspective;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ol className="grid gap-2">
      {moves.map((b) => {
        const key = keyOf(b);
        return (
          <Row
            key={key}
            b={b}
            open={open === key}
            onToggle={() => setOpen(open === key ? null : key)}
            perspective={perspective}
          />
        );
      })}
    </ol>
  );
}
