import Link from 'next/link';
import type { MyOpening } from '@chess-prep/engine';
import { percent, plural } from '@/lib/format';
import { GENERIC_FAMILIES, isBehind } from '@/lib/my-openings-advice';
import { openingNameRu } from '@/lib/opening-names';
import { OPENING_MIN_GAMES } from '@/lib/openings-merge';
import { cn } from '@/lib/utils';

const ROW = '-mx-2 flex items-baseline gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-stone-100';

function Name({ o }: { o: MyOpening }) {
  return (
    <span className={cn('min-w-0 flex-1 truncate', GENERIC_FAMILIES.has(o.family) && 'text-muted')}>
      {openingNameRu(o.family)}
    </span>
  );
}

/**
 * Строки дебютов от 5 партий: название, партий, процент (красным — хуже обычного).
 * Остальные свёрнуты: по ним ещё нет вывода, на виду они только шумят.
 */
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
  const shown = openings.filter((o) => o.games >= OPENING_MIN_GAMES).slice(0, max);
  const rest = openings.filter((o) => !shown.includes(o));
  const few = rest.filter((o) => o.games >= 2);
  const single = rest.length - few.length;
  return (
    <>
      {shown.length > 0 && (
        <ul className="grid">
          {shown.map((o) => (
            <li key={o.family}>
              <Link href={href(o.family)} className={ROW}>
                <Name o={o} />
                <span className="shrink-0 text-muted tabular-nums">{o.games}</span>
                <span
                  className={cn(
                    'w-10 shrink-0 text-right tabular-nums',
                    isBehind(o, baseline) ? 'font-medium text-loss' : 'text-stone-700',
                  )}
                >
                  {percent(o.points / o.games)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <details className="group text-xs text-muted">
          <summary className="cursor-pointer select-none hover:text-stone-700">
            {shown.length > 0 ? 'Ещё' : 'Пока'} {rest.length}{' '}
            {plural(rest.length, ['дебют', 'дебюта', 'дебютов'])} — меньше {OPENING_MIN_GAMES}{' '}
            партий в каждом
          </summary>
          <ul className="mt-1 grid">
            {few.map((o) => (
              <li key={o.family}>
                <Link href={href(o.family)} className={ROW}>
                  <Name o={o} />
                  <span className="shrink-0 tabular-nums">{o.games}</span>
                </Link>
              </li>
            ))}
          </ul>
          {single > 0 && (
            <p className="mt-1">
              {few.length > 0 ? 'И ещё' : ''} {single}{' '}
              {plural(single, ['дебют', 'дебюта', 'дебютов'])} по 1 партии.
            </p>
          )}
        </details>
      )}
    </>
  );
}
