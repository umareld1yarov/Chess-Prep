import type { RepertoireReport } from '@chess-prep/engine';
import { mergeOpenings } from '@/lib/openings-merge';
import { openingNameRu } from '@/lib/opening-names';
import { gamesLabel, percent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { NoData, Panel } from './panel';

const MAX_ROWS = 4;

/** Самые частые дебюты: ваш результат в них против обычного. */
export function OpeningsPanel({
  report,
  moreHref,
}: {
  report: RepertoireReport;
  moreHref: string;
}) {
  const { rows, baseline } = mergeOpenings(report, MAX_ROWS);
  return (
    <Panel icon="book" title="Дебюты" more={{ href: moreHref, label: 'Все дебюты' }}>
      {rows.length === 0 || baseline === null ? (
        <NoData>Мало партий в одних и тех же дебютах, чтобы сравнивать.</NoData>
      ) : (
        <div className="grid gap-3">
          <p className="text-sm text-muted">
            Ваш результат и разница со средним ({percent(baseline)})
          </p>
          <ul className="grid gap-1">
            {rows.map((r) => {
              const score = r.points / r.games;
              const delta = Math.round((score - baseline) * 100);
              return (
                <li
                  key={r.name}
                  className="grid grid-cols-[1fr_auto_44px] items-baseline gap-3 border-t border-stone-200 py-2.5 first:border-t-0"
                >
                  <span className="grid">
                    <span className="line-clamp-2 font-medium">{openingNameRu(r.name)}</span>
                    <span className="text-xs text-muted">{gamesLabel(r.games)}</span>
                  </span>
                  <span className="font-semibold">{percent(score)}</span>
                  <span
                    className={cn(
                      'text-right text-sm font-medium',
                      delta <= -5 ? 'text-loss' : delta >= 5 ? 'text-win' : 'text-muted',
                    )}
                  >
                    {delta > 0 ? `+${delta}` : delta < 0 ? `−${-delta}` : '0'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Panel>
  );
}
