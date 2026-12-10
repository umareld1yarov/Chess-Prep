'use client';

import { useState, type ReactNode } from 'react';
import type { MatchupSection } from '@chess-prep/engine';
import { drillHref, withMe } from '@/lib/drill';
import type { ReportQuery } from '@/lib/load-report';
import { cn } from '@/lib/utils';
import { COLOR_LABEL, TIME_CLASS_LABEL } from '@/lib/format';
import { ExpectedLineCard } from './expected-line-card';
import { GamePlanCard } from './game-plan-card';
import { MeetingsCard } from './meetings-card';

/** Переключатель «контроль времени × ваш цвет» и карточки выбранной встречи сеткой. */
export function MatchupView({
  sections,
  opponentQuery,
  meQuery,
  aside,
}: {
  sections: MatchupSection[];
  /** Ники соперника: для прогона дебюта против него. */
  opponentQuery?: ReportQuery;
  /** Ваши ники из адреса (гость): прогон вернёт по ним назад. */
  meQuery?: ReportQuery;
  /** Карточка рядом со встречами (тильт соперника): не зависит от выбранного контроля. */
  aside?: ReactNode;
}) {
  // По умолчанию — встреча, где у обоих больше всего партий.
  const sample = (s: MatchupSection) => Math.min(s.myGames, s.opponentGames);
  const busiest = sections.reduce(
    (best, s, i) => (sample(s) > sample(sections[best] ?? s) ? i : best),
    0,
  );
  const [selected, setSelected] = useState(busiest);
  const section = sections[selected] ?? sections[0];
  if (!section) return null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div
          className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-stone-200 bg-sheet p-1"
          role="tablist"
          aria-label="Контроль времени и ваш цвет"
        >
          {sections.map((s, i) => (
            <button
              key={`${s.timeClass}-${s.myColor}`}
              role="tab"
              aria-selected={i === selected}
              onClick={() => setSelected(i)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm transition-colors',
                i === selected
                  ? 'bg-felt-soft font-medium text-felt'
                  : 'text-muted hover:bg-stone-100 hover:text-ink',
              )}
            >
              {TIME_CLASS_LABEL[s.timeClass]}, вы {COLOR_LABEL[s.myColor].toLowerCase()}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          Партий здесь: {section.myGames} у вас · {section.opponentGames} у соперника
        </p>
      </div>

      {section.insufficientData && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Мало партий: у кого-то из вас меньше 10 в этом контроле этим цветом — выводы ненадёжны.
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <GamePlanCard plan={section.plan} />
        <ExpectedLineCard
          line={section.line}
          {...(opponentQuery && { drillHref: drillHref(withMe(opponentQuery, meQuery), section) })}
        />
      </div>
      <div className={cn('grid gap-4', aside && 'xl:grid-cols-[1.4fr_1fr]')}>
        <MeetingsCard meetings={section.meetings} />
        {aside}
      </div>
    </div>
  );
}
