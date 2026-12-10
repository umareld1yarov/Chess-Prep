import Link from 'next/link';
import type { MyOpening } from '@chess-prep/engine';
import { percent, plural } from '@/lib/format';
import { GENERIC_FAMILIES, isBehind } from '@/lib/my-openings-advice';
import { openingNameRu } from '@/lib/opening-names';
import { OPENING_MIN_GAMES } from '@/lib/openings-merge';
import { cn } from '@/lib/utils';

/** Строки дебютов: название, партий, процент (от 5 партий, красным — хуже обычного). */
export function RepertoireRows({
  openings,
  baseline,
  href,
  max,
}: {
  openings: readonly MyOpening[];
  baseline: number | null;
  href: (family: string) => string;
  max: number;
}) {
  const shown = openings.filter((o) => o.games >= 2).slice(0, max);
  const rest = openings.length - shown.length;
  return (
    <>
      <ul className="grid">
        {shown.map((o) => (
          <li key={o.family}>
            <Link
              href={href(o.family)}
              className="-mx-2 flex items-baseline gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-stone-100"
            >
              <span
                className={cn(
                  'min-w-0 flex-1 truncate',
                  GENERIC_FAMILIES.has(o.family) && 'text-muted',
                )}
              >
                {openingNameRu(o.family)}
              </span>
              <span className="shrink-0 text-muted tabular-nums">{o.games}</span>
              <span
                className={cn(
                  'w-10 shrink-0 text-right tabular-nums',
                  isBehind(o, baseline) ? 'font-medium text-loss' : 'text-stone-700',
                )}
              >
                {o.games >= OPENING_MIN_GAMES ? percent(o.points / o.games) : '—'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <p className="text-xs text-muted">
          {shown.length > 0 ? 'И ещё' : 'Пока'} {rest}{' '}
          {plural(rest, ['дебют', 'дебюта', 'дебютов'])} по 1 партии.
        </p>
      )}
    </>
  );
}
