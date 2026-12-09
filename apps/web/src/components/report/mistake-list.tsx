'use client';

import { useState } from 'react';
import type { Mistake } from '@chess-prep/engine';
import { AnalysisBoard } from '@/components/analysis/analysis-board';
import { legalPrefix, sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurine } from '@/lib/figurine';
import { KIND_LABEL, MistakeRow } from './mistake-row';

const GREEN = ARROW_BEST;
const RED = ARROW_PLAYED;

const keyOf = (m: Mistake) => `${m.gameId}-${m.ply}`;

const arrow = (uci: string, color: string) => ({
  startSquare: uci.slice(0, 2),
  endSquare: uci.slice(2, 4),
  color,
});

/** Позиция перед ошибкой на доске анализа: зелёная — лучший ход, красная — сыгранный. */
export function MistakeBoard({
  mistake: m,
  orientation = m.color,
}: {
  mistake: Mistake;
  /** Чьими глазами смотреть: по умолчанию — того, кто ошибся. */
  orientation?: Mistake['color'];
}) {
  const line = m.evalAfter.line;
  const moves = legalPrefix(
    m.fenBefore,
    m.bestSan ? (line?.[0] === m.bestSan ? line : [m.bestSan]) : [],
  );
  const played = sanToUci(m.fenBefore, m.san);
  const best = m.evalAfter.best;
  return (
    <div className="order-last mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 p-3">
      <AnalysisBoard
        id={`mistake-${keyOf(m).replace(/[^A-Za-z0-9-]/g, '-')}`}
        startFen={m.fenBefore}
        initial={{ moves, cursor: 0 }}
        orientation={orientation}
        hintArrows={[
          ...(best ? [arrow(best, GREEN)] : []),
          ...(played && played !== best ? [arrow(played, RED)] : []),
        ]}
      >
        <p className="text-sm">
          В партии было <span className="font-semibold">{figurine(m.san)}</span> —{' '}
          {KIND_LABEL[m.kind]}
          {m.bestSan && (
            <>
              . Лучше <span className="font-semibold text-win">{figurine(m.bestSan)}</span> (зелёная
              стрелка)
            </>
          )}
          . Двигайте фигуры и смотрите, что было бы дальше.
        </p>
      </AnalysisBoard>
    </div>
  );
}

/** Ошибки-доказательства с кнопкой «Разобрать»: открыта одна доска — движок на странице один. */
export function MistakeList({ mistakes }: { mistakes: Mistake[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="grid gap-1">
      {mistakes.map((m) => {
        const key = keyOf(m);
        const isOpen = open === key;
        return (
          <MistakeRow
            key={key}
            mistake={m}
            action={
              <>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : key)}
                  className="rounded bg-stone-200 px-2 py-0.5 text-xs hover:bg-stone-300"
                  aria-expanded={isOpen}
                >
                  {isOpen ? 'Скрыть' : 'Разобрать'}
                </button>
                {isOpen && <MistakeBoard mistake={m} />}
              </>
            }
          />
        );
      })}
    </ul>
  );
}
