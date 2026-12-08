'use client';

import { useState } from 'react';
import type { RepertoireReport } from '@chess-prep/engine';
import { cn } from '@/lib/utils';
import { COLOR_LABEL, gamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { MoveTreeCard } from './move-tree-card';
import { OpeningsCard } from './openings-card';
import { WeaknessesCard } from './weaknesses-card';

/** Переключатель «контроль времени × цвет» и карточки выбранной секции. */
export function ReportView({
  report,
  perspective,
  trainHref,
}: {
  report: RepertoireReport;
  perspective: Perspective;
  trainHref?: string;
}) {
  const [selected, setSelected] = useState(0);
  const section = report.sections[selected] ?? report.sections[0];
  if (!section) return null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        {report.sections.map((s, i) => (
          <button
            key={`${s.timeClass}-${s.color}`}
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
            {TIME_CLASS_LABEL[s.timeClass]} · {COLOR_LABEL[s.color].toLowerCase()}
            <span className="ml-1.5 opacity-60">{s.games}</span>
          </button>
        ))}
      </div>

      {section.insufficientData && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Недостаточно данных: всего {gamesLabel(section.games)}. Выводы по этой секции ненадёжны.
        </p>
      )}

      <WeaknessesCard
        weaknesses={section.weaknesses}
        insufficientData={section.insufficientData}
        perspective={perspective}
      />
      <OpeningsCard
        openings={section.openings}
        games={section.games}
        perspective={perspective}
        {...(perspective === 'self' && { trainHref })}
      />
      <MoveTreeCard tree={section.tree} games={section.games} perspective={perspective} />
    </div>
  );
}
