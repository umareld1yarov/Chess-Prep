'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { VisitGame } from '@chess-prep/engine';
import { figurineText } from '@/lib/figurine';
import { markVisit } from '@/lib/last-visit';
import { sinceVisitParts, type VisitPart } from '@/lib/since-visit';
import { cn } from '@/lib/utils';

const TONE: Record<VisitPart['tone'], string> = {
  good: 'text-win',
  bad: 'text-loss',
  neutral: 'text-ink',
};

/**
 * «С прошлого входа: 4 новые партии: +3 −1 · без зевков · 3… h6 не повторили» — одна строка
 * сверху «Моей игры». Дата прошлого захода — в браузере; нечего сказать — строки нет.
 */
export function SinceVisit({
  games,
  visitKey,
  habitsHref,
}: {
  games: VisitGame[];
  visitKey: string;
  /** Тренировка привычек в дебюте: «снова 3… h6» ведёт туда. */
  habitsHref: string;
}) {
  const [prev, setPrev] = useState<number | null>(null);
  useEffect(() => setPrev(markVisit(visitKey, Date.now())), [visitKey]);
  const parts = sinceVisitParts(games, prev);
  if (!parts) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-lg border border-stone-200 bg-sheet px-4 py-2.5 text-sm">
      <span className="text-muted">С прошлого входа:</span>
      {parts.map((p, i) => (
        <span key={p.text} className={cn('font-medium', TONE[p.tone])}>
          {i > 0 && <span className="mr-2 font-normal text-muted">·</span>}
          {p.habit ? (
            <Link
              href={habitsHref}
              className="underline decoration-dotted underline-offset-2 hover:decoration-solid"
            >
              {figurineText(p.text)}
            </Link>
          ) : (
            figurineText(p.text)
          )}
        </span>
      ))}
    </p>
  );
}
