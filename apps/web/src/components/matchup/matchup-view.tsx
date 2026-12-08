'use client';

import { useState } from 'react';
import type { MatchupSection } from '@chess-prep/engine';
import { cn } from '@/lib/utils';
import { COLOR_LABEL, ofGamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import { ExpectedLineCard } from './expected-line-card';
import { GamePlanCard } from './game-plan-card';
import { MeetingsCard } from './meetings-card';

/** Переключатель «контроль времени × ваш цвет» и карточки выбранной встречи. */
export function MatchupView({ sections }: { sections: MatchupSection[] }) {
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
      <div className="flex flex-wrap gap-2" role="tablist">
        {sections.map((s, i) => (
          <button
            key={`${s.timeClass}-${s.myColor}`}
            role="tab"
            aria-selected={i === selected}
            onClick={() => setSelected(i)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm transition-colors',
              i === selected
                ? 'border-felt bg-felt text-white'
                : 'border-stone-300 bg-sheet hover:border-stone-500',
            )}
          >
            {TIME_CLASS_LABEL[s.timeClass]} · вы {COLOR_LABEL[s.myColor].toLowerCase()}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted">
        На основе {ofGamesLabel(section.myGames)} у вас и {ofGamesLabel(section.opponentGames)} у
        соперника в этом контроле.
      </p>
      {section.insufficientData && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Недостаточно данных: у кого-то из вас меньше 10 партий в этом контроле этим цветом. Выводы
          ненадёжны.
        </p>
      )}

      <GamePlanCard plan={section.plan} />
      <ExpectedLineCard line={section.line} />
      <MeetingsCard meetings={section.meetings} />
    </div>
  );
}
