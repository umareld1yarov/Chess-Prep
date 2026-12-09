import type { Color, OpeningWeakness, RepertoireReport, TimeClass } from '@chess-prep/engine';
import { NoData, Panel } from '@/components/me/panel';
import { DrillLink } from '@/components/drill/drill-link';
import { EvidenceLinks } from '@/components/report/evidence-links';
import { formatLine, gamesLabel, percent, TIME_CLASS_LABEL } from '@/lib/format';
import { openingNameRu } from '@/lib/opening-names';

const MAX_ROWS = 4;
const WHEN: Record<Color, string> = { white: 'Он белыми', black: 'Он чёрными' };

interface Spot {
  color: Color;
  timeClass: TimeClass;
  w: OpeningWeakness;
}

/** Слабые линии из всех секций с достаточными данными: сильнее провал — выше. */
function spots(report: RepertoireReport): Spot[] {
  return report.sections
    .filter((s) => !s.insufficientData)
    .flatMap((s) => s.weaknesses.map((w) => ({ color: s.color, timeClass: s.timeClass, w })))
    .sort((a, b) => b.w.baseline - b.w.adjustedScore - (a.w.baseline - a.w.adjustedScore))
    .slice(0, MAX_ROWS);
}

/** «Куда вести партию»: дебюты и линии, где соперник набирает заметно меньше обычного. */
export function SteerPanel({
  report,
  moreHref,
  drillHref,
}: {
  report: RepertoireReport;
  moreHref: string;
  /** Прогон дебюта против соперника. */
  drillHref?: string;
}) {
  const list = spots(report);
  return (
    <Panel icon="target" title="Куда вести партию" more={{ href: moreHref, label: 'Все линии' }}>
      {list.length === 0 ? (
        <NoData>
          Явных слабых линий не видно: в частых дебютах соперник набирает на своём обычном уровне.
        </NoData>
      ) : (
        <ol className="-my-3 divide-y divide-stone-200">
          {list.map(({ color, timeClass, w }, i) => (
            <li
              key={`${color}-${timeClass}-${w.kind}-${w.name}-${w.moves.join(' ')}`}
              className="grid grid-cols-[20px_1fr_auto] gap-x-3 gap-y-1 py-3"
            >
              <span
                className={`pt-0.5 text-sm tabular-nums ${i === 0 ? 'font-semibold text-felt' : 'text-muted'}`}
              >
                {i + 1}
              </span>
              <div className="grid gap-0.5">
                <h3 className="text-[15px] font-medium">
                  {w.kind === 'opening' ? `«${openingNameRu(w.name ?? '')}»` : formatLine(w.moves)}
                </h3>
                <p className="text-sm text-muted">
                  {w.kind === 'line' && w.name && `${openingNameRu(w.name)}. `}
                  {WHEN[color]}, {TIME_CLASS_LABEL[timeClass].toLowerCase()},{' '}
                  {gamesLabel(w.stats.games)}
                </p>
              </div>
              <p className="text-right">
                <span className="block font-semibold text-loss">{percent(w.stats.score)}</span>
                <span className="text-xs text-muted">обычно {percent(w.baseline)}</span>
              </p>
              <div className="col-start-2 col-end-4">
                <EvidenceLinks examples={w.stats.examples} />
              </div>
            </li>
          ))}
        </ol>
      )}
      {drillHref && <DrillLink href={drillHref}>Сыграть дебют против него</DrillLink>}
    </Panel>
  );
}
