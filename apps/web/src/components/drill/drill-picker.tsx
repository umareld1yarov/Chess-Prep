import Link from 'next/link';
import { drillHref, type DrillMode, type DrillSection } from '@/lib/drill';
import { COLOR_LABEL, ofGamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import type { ReportQuery } from '@/lib/load-report';
import { cn } from '@/lib/utils';

const BAR =
  'inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-stone-200 bg-sheet p-1';
const tabClass = (active: boolean) =>
  cn(
    'rounded-md px-3 py-1.5 text-sm transition-colors',
    active ? 'bg-felt-soft font-medium text-felt' : 'text-muted hover:bg-stone-100 hover:text-ink',
  );

const MODES: { mode: DrillMode; label: string }[] = [
  { mode: 'drill', label: 'Прогон дебюта' },
  { mode: 'game', label: 'Партия целиком' },
];

/** Режим: только дебют или партия до конца. */
export function DrillModeTabs({
  query,
  section,
  mode,
}: {
  query: ReportQuery;
  section: DrillSection;
  mode: DrillMode;
}) {
  return (
    <nav className={BAR} aria-label="Режим">
      {MODES.map((m) => (
        <Link
          key={m.mode}
          href={drillHref(query, section, m.mode)}
          aria-current={m.mode === mode ? 'page' : undefined}
          className={tabClass(m.mode === mode)}
        >
          {m.label}
        </Link>
      ))}
    </nav>
  );
}

/** Переключатель «контроль × ваш цвет»: только там, где у соперника есть партии. */
export function DrillPicker({
  sections,
  current,
  query,
  mode,
}: {
  sections: DrillSection[];
  current: DrillSection;
  query: ReportQuery;
  mode: DrillMode;
}) {
  return (
    <nav className={BAR} aria-label="Контроль времени и ваш цвет">
      {sections.map((s) => {
        const active = s.timeClass === current.timeClass && s.myColor === current.myColor;
        return (
          <Link
            className={tabClass(active)}
            key={`${s.timeClass}-${s.myColor}`}
            href={drillHref(query, s, mode)}
            aria-current={active ? 'page' : undefined}
            title={`У соперника ${ofGamesLabel(s.games)}`}
          >
            {TIME_CLASS_LABEL[s.timeClass]}, вы {COLOR_LABEL[s.myColor].toLowerCase()}
          </Link>
        );
      })}
    </nav>
  );
}
