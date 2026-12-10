import type { Color, RepertoireReport } from '@chess-prep/engine';
import { NoData, Panel } from '@/components/me/panel';
import { DrillLink } from '@/components/drill/drill-link';
import { EvidenceLinks } from '@/components/report/evidence-links';
import { formatLine, gamesLabel, percent, TIME_CLASS_LABEL } from '@/lib/format';
import { figurine } from '@/lib/figurine';
import { openingNameRu } from '@/lib/opening-names';
import { spots } from '@/lib/steer';
import type { Perspective } from '@/lib/perspective';

const WHEN: Record<Perspective, Record<Color, string>> = {
  opponent: { white: 'Он белыми', black: 'Он чёрными' },
  self: { white: 'Вы белыми', black: 'Вы чёрными' },
};

const TEXT: Record<Perspective, { title: string; empty: string; drill: string }> = {
  opponent: {
    title: 'Куда вести партию',
    empty: 'Слабых линий не видно: в частых дебютах он набирает как обычно.',
    drill: 'Сыграть дебют против него',
  },
  self: {
    title: 'Куда вас поведут',
    empty: 'Слабых линий не видно: в частых дебютах вы набираете как обычно.',
    drill: 'Прогнать свои дебюты против себя',
  },
};

/** «Куда вести партию»: дебюты и линии, где соперник набирает заметно меньше обычного. */
export function SteerPanel({
  report,
  moreHref,
  drillHref,
  perspective = 'opponent',
}: {
  report: RepertoireReport;
  moreHref: string;
  /** Прогон дебюта против соперника. */
  drillHref?: string;
  /** self — «глазами соперника»: куда поведут вас. */
  perspective?: Perspective;
}) {
  const list = spots(report);
  const text = TEXT[perspective];
  return (
    <Panel icon="target" title={text.title} more={{ href: moreHref, label: 'Все линии' }}>
      {list.length === 0 ? (
        <NoData>{text.empty}</NoData>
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
                  {w.kind === 'opening'
                    ? `«${openingNameRu(w.name ?? '')}»`
                    : figurine(formatLine(w.moves))}
                </h3>
                <p className="text-sm text-muted">
                  {w.kind === 'line' && w.name
                    ? `${openingNameRu(w.name)} · ${WHEN[perspective][color].toLowerCase()}`
                    : WHEN[perspective][color]}{' '}
                  · {TIME_CLASS_LABEL[timeClass].toLowerCase()} · {gamesLabel(w.stats.games)}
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
      {drillHref && <DrillLink href={drillHref}>{text.drill}</DrillLink>}
    </Panel>
  );
}
