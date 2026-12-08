import type { RepertoireReport } from '@chess-prep/engine';
import { openingNameRu } from '@/lib/opening-names';
import { gamesLabel, percent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { NoData, Panel } from './panel';

const MAX_ROWS = 4;
/** Меньше партий в дебюте — разница с обычным результатом случайна. */
const MIN_GAMES = 5;

interface Row {
  name: string;
  games: number;
  points: number;
}

/** Дебюты всех контролей и обоих цветов вместе: партии и очки по названию семейства. */
function mergeOpenings(report: RepertoireReport): { rows: Row[]; baseline: number | null } {
  const by = new Map<string, Row>();
  let games = 0;
  let points = 0;
  for (const s of report.sections) {
    for (const o of s.openings) {
      const p = o.stats.wins + o.stats.draws / 2;
      games += o.stats.games;
      points += p;
      const row = by.get(o.name) ?? { name: o.name, games: 0, points: 0 };
      row.games += o.stats.games;
      row.points += p;
      by.set(o.name, row);
    }
  }
  const rows = [...by.values()]
    .filter((r) => r.games >= MIN_GAMES)
    .sort((a, b) => b.games - a.games)
    .slice(0, MAX_ROWS);
  return { rows, baseline: games > 0 ? points / games : null };
}

/** Самые частые дебюты: ваш результат в них против обычного. */
export function OpeningsPanel({
  report,
  moreHref,
}: {
  report: RepertoireReport;
  moreHref: string;
}) {
  const { rows, baseline } = mergeOpenings(report);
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
