'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { OpeningHabit } from '@chess-prep/engine';
import { browserEngine } from '@/lib/analysis/browser-engine';
import { StaticBoard, type BoardArrow } from '@/components/analysis/static-board';
import { sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurine } from '@/lib/figurine';
import { moveLabel, plural } from '@/lib/format';
import { openingNameRu } from '@/lib/opening-names';

/** Хватает для дебютной позиции и считается за пару секунд. */
const DEPTH = 16;

const BUTTON =
  'w-fit rounded-lg bg-felt px-4 py-2 text-sm font-medium text-white hover:bg-felt-dark';

const arrow = (fen: string, san: string | null, color: string): BoardArrow[] => {
  const uci = san ? sanToUci(fen, san) : null;
  return uci ? [{ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color }] : [];
};

/** Лучший ход: из оценок партий, иначе — посчитать в браузере. */
function useBest(h: OpeningHabit | undefined): string | null {
  const [found, setFound] = useState<string | null>(null);
  const fen = h && !h.best ? h.fen : null;
  useEffect(() => {
    if (!fen) return;
    let alive = true;
    void browserEngine()
      .evaluate(fen, DEPTH)
      .then((line) => alive && setFound(line?.san[0] ?? null));
    return () => {
      alive = false;
    };
  }, [fen]);
  return h?.best ?? found;
}

export interface HabitItem {
  habit: OpeningHabit;
  /** Страница своего дебюта, где эта привычка. */
  href: string;
}

/**
 * Главная привычка в дебютах — на доске: красная стрелка — ваш привычный ход, зелёная —
 * лучший; крупно ход и «в 7 из 7 партий», одна кнопка. Остальные привычки — одной строкой.
 */
export function HabitHero({
  items,
  trainHref,
}: {
  items: readonly HabitItem[];
  trainHref: string;
}) {
  const [first, ...rest] = items;
  const h = first?.habit;
  const best = useBest(h);
  if (!first || !h) return null;
  const move = (san: string) => figurine(moveLabel(h.ply + 1, san));
  return (
    <div className="grid items-center gap-4 rounded-xl border border-stone-200 bg-sheet p-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6">
      <Link href={first.href} className="mx-auto w-full max-w-[260px] sm:max-w-none">
        <StaticBoard
          id={`habit-${h.ply}-${h.san}`}
          fen={h.fen}
          orientation={h.color}
          coordinates={false}
          arrows={[...arrow(h.fen, best, ARROW_BEST), ...arrow(h.fen, h.san, ARROW_PLAYED)]}
        />
      </Link>
      <div className="grid gap-3">
        <div>
          <p className="text-sm text-muted">
            Главная привычка ·{' '}
            <Link href={first.href} className="hover:underline">
              {openingNameRu(h.family)}, {h.color === 'white' ? 'белыми' : 'чёрными'}
            </Link>
          </p>
          <p className="text-3xl font-semibold text-loss">{move(h.san)}</p>
          <p className="text-sm text-stone-700">
            слабее лучшего в {h.times} из {h.analyzed}{' '}
            {plural(h.analyzed, ['партии', 'партий', 'партий'])}
            {best && (
              <>
                {' '}
                · лучше <span className="font-semibold text-win">{move(best)}</span>
              </>
            )}
          </p>
        </div>
        <Link href={trainHref} className={BUTTON}>
          {items.length > 1 ? `Исправить привычки (${items.length})` : 'Исправить привычку'}
        </Link>
        {rest.length > 0 && (
          <p className="text-xs text-muted">
            Ещё:{' '}
            {rest.slice(0, 3).map(({ habit: r, href }, i) => (
              <span key={`${r.fen}-${r.san}`}>
                {i > 0 && ', '}
                <Link href={href} className="text-loss hover:underline">
                  {figurine(moveLabel(r.ply + 1, r.san))}
                </Link>
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}
