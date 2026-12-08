import type { Color, RepertoireReport } from '@chess-prep/engine';
import { NoData, Panel } from '@/components/me/panel';
import { gamesLabel, percent } from '@/lib/format';
import { openingNameRu } from '@/lib/opening-names';

const MAX_ROWS = 3;
const TITLE: Record<Color, string> = { white: 'Белыми', black: 'Чёрными' };

interface Row {
  name: string;
  games: number;
  points: number;
}

/** Дебюты одного цвета из всех контролей времени: партии и очки по семейству. */
function byColor(report: RepertoireReport, color: Color): { rows: Row[]; games: number } {
  const map = new Map<string, Row>();
  let games = 0;
  for (const s of report.sections) {
    if (s.color !== color) continue;
    for (const o of s.openings) {
      games += o.stats.games;
      const row = map.get(o.name) ?? { name: o.name, games: 0, points: 0 };
      row.games += o.stats.games;
      row.points += o.stats.wins + o.stats.draws / 2;
      map.set(o.name, row);
    }
  }
  const rows = [...map.values()].sort((a, b) => b.games - a.games).slice(0, MAX_ROWS);
  return { rows, games };
}

function Column({ report, color }: { report: RepertoireReport; color: Color }) {
  const { rows, games } = byColor(report, color);
  return (
    <div className="grid content-start gap-2">
      <h3 className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{TITLE[color]}</span>
        <span className="text-xs text-muted">{gamesLabel(games)}</span>
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">Партий нет.</p>
      ) : (
        <ul className="grid">
          {rows.map((r) => (
            <li
              key={r.name}
              className="grid grid-cols-[1fr_auto] items-baseline gap-3 border-t border-stone-200 py-2"
            >
              <span className="grid">
                <span className="text-sm">{openingNameRu(r.name)}</span>
                <span className="text-xs text-muted">
                  {gamesLabel(r.games)} ({percent(r.games / games)})
                </span>
              </span>
              <span className="text-sm font-semibold">{percent(r.points / r.games)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Репертуар соперника: что он чаще всего играет каждым цветом и сколько там набирает. */
export function RepertoirePanel({
  report,
  moreHref,
}: {
  report: RepertoireReport;
  moreHref: string;
}) {
  return (
    <Panel icon="book" title="Репертуар" more={{ href: moreHref, label: 'Дерево ходов' }}>
      {report.totalGames === 0 ? (
        <NoData>Партий нет — репертуар строить не из чего.</NoData>
      ) : (
        <div className="grid gap-5">
          <p className="text-sm text-muted">Частые дебюты и его результат в них (очки)</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <Column report={report} color="white" />
            <Column report={report} color="black" />
          </div>
        </div>
      )}
    </Panel>
  );
}
