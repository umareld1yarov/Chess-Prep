'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Color, MatchupSection, TimeClass } from '@chess-prep/engine';
import { drillHref, withMe } from '@/lib/drill';
import { TIME_CLASS_LABEL } from '@/lib/format';
import type { ReportQuery } from '@/lib/load-report';
import { expectedMoves, prepLines } from '@/lib/prep-plan';
import { cn } from '@/lib/utils';

const COLORS: readonly Color[] = ['white', 'black'];
const TITLE = { white: 'Вы белыми', black: 'Вы чёрными' } as const;
const CARD = 'grid content-start gap-3 rounded-xl border border-stone-200 bg-sheet p-4';

function ColorPlan({
  color,
  section,
  drill,
  timeClass,
}: {
  color: Color;
  section: MatchupSection | undefined;
  drill: string | null;
  timeClass: TimeClass;
}) {
  if (!section) {
    return (
      <div className={CARD}>
        <h3 className="font-semibold">{TITLE[color]}</h3>
        <p className="text-sm text-muted">
          В {TIME_CLASS_LABEL[timeClass].toLowerCase()}е так вы ещё не встречались: у кого-то из вас
          нет партий этим цветом.
        </p>
      </div>
    );
  }
  const moves = expectedMoves(section);
  const lines = prepLines(section);
  return (
    <div className={CARD}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold">{TITLE[color]}</h3>
        <span className="text-xs text-muted">
          партий: ваших {section.myGames} · его {section.opponentGames}
        </span>
      </div>
      {moves && (
        <div>
          <p className="text-xs text-muted">Скорее всего будет</p>
          <p className="font-medium">{moves}</p>
        </div>
      )}
      {lines.length > 0 && (
        <ul className="grid gap-1.5 text-sm">
          {lines.map((l) => (
            <li key={l.text} className="flex items-baseline justify-between gap-3">
              <span>{l.text}</span>
              <span
                className={cn(
                  'shrink-0 text-xs font-medium',
                  l.tone === 'good' ? 'text-win' : 'text-loss',
                )}
              >
                {l.stat}
              </span>
            </li>
          ))}
        </ul>
      )}
      {section.insufficientData && (
        <p className="text-xs text-amber-700">Мало партий — выводы ненадёжны.</p>
      )}
      {drill && (
        <Link href={drill} className="w-fit text-sm font-medium text-felt hover:underline">
          Прогнать дебют →
        </Link>
      )}
    </div>
  );
}

/**
 * План на партию: две колонки «Вы белыми» / «Вы чёрными» — цвет до партии не известен,
 * переключать не нужно. Контроль — переключатель, по умолчанию тот, где больше партий.
 */
export function PrepView({
  sections,
  opponentQuery,
  meQuery,
}: {
  sections: MatchupSection[];
  opponentQuery?: ReportQuery;
  meQuery?: ReportQuery;
}) {
  const sample = (tc: TimeClass) =>
    sections
      .filter((s) => s.timeClass === tc)
      .reduce((n, s) => n + Math.min(s.myGames, s.opponentGames), 0);
  const classes = [...new Set(sections.map((s) => s.timeClass))].sort(
    (a, b) => sample(b) - sample(a),
  );
  const [timeClass, setTimeClass] = useState(classes[0]);
  if (!timeClass) return null;
  const query = opponentQuery && withMe(opponentQuery, meQuery);
  return (
    <div className="grid gap-3">
      {classes.length > 1 && (
        <div
          className="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-stone-200 bg-sheet p-1"
          role="tablist"
          aria-label="Контроль времени"
        >
          {classes.map((tc) => (
            <button
              key={tc}
              role="tab"
              aria-selected={tc === timeClass}
              onClick={() => setTimeClass(tc)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm transition-colors',
                tc === timeClass
                  ? 'bg-felt-soft font-medium text-felt'
                  : 'text-muted hover:bg-stone-100 hover:text-ink',
              )}
            >
              {TIME_CLASS_LABEL[tc]}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {COLORS.map((color) => {
          const section = sections.find((s) => s.timeClass === timeClass && s.myColor === color);
          return (
            <ColorPlan
              key={color}
              color={color}
              section={section}
              timeClass={timeClass}
              drill={query && section ? drillHref(query, section) : null}
            />
          );
        })}
      </div>
    </div>
  );
}
