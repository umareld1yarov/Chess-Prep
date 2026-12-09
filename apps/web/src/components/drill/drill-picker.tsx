import Link from 'next/link';
import { drillHref, type DrillSection } from '@/lib/drill';
import { COLOR_LABEL, ofGamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import type { ReportQuery } from '@/lib/load-report';
import { cn } from '@/lib/utils';

/** Переключатель «контроль × ваш цвет»: только там, где у соперника есть партии. */
export function DrillPicker({
  sections,
  current,
  query,
}: {
  sections: DrillSection[];
  current: DrillSection;
  query: ReportQuery;
}) {
  return (
    <nav
      className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-stone-200 bg-sheet p-1"
      aria-label="Контроль времени и ваш цвет"
    >
      {sections.map((s) => {
        const active = s.timeClass === current.timeClass && s.myColor === current.myColor;
        return (
          <Link
            key={`${s.timeClass}-${s.myColor}`}
            href={drillHref(query, s)}
            aria-current={active ? 'page' : undefined}
            title={`У соперника ${ofGamesLabel(s.games)}`}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm transition-colors',
              active
                ? 'bg-felt-soft font-medium text-felt'
                : 'text-muted hover:bg-stone-100 hover:text-ink',
            )}
          >
            {TIME_CLASS_LABEL[s.timeClass]}, вы {COLOR_LABEL[s.myColor].toLowerCase()}
          </Link>
        );
      })}
    </nav>
  );
}
