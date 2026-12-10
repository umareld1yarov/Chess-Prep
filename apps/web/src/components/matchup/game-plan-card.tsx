import type { PlanItem } from '@chess-prep/engine';
import { NoData, Panel } from '@/components/me/panel';
import { cn } from '@/lib/utils';
import { formatLine, gamesLabel, inGamesLabel, percent } from '@/lib/format';
import { figurine, figurineText } from '@/lib/figurine';
import { lineEndText } from '@/lib/matchup-text';
import { EvidenceLinks } from '../report/evidence-links';
import { openingNameRu } from '@/lib/opening-names';

function SteerItem({ item }: { item: Extract<PlanItem, { kind: 'steer' }> }) {
  const w = item.weakness;
  const where =
    w.kind === 'line' ? (
      <>
        Ведите в линию <span>{figurine(formatLine(w.moves))}</span>
      </>
    ) : (
      <>Ведите в дебют «{openingNameRu(w.name ?? '')}»</>
    );
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <h3 className="text-[15px] font-medium">{where}</h3>
          <p className="text-sm text-muted">
            {gamesLabel(w.stats.games)} ·{' '}
            {item.youPlayIt ? 'вы уже так играете' : 'вы так не играете — подготовьте заранее'}
          </p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block font-semibold text-loss">{percent(w.stats.score)}</span>
          <span className="text-xs text-muted">обычно {percent(w.baseline)}</span>
        </p>
      </div>
      <EvidenceLinks examples={w.stats.examples} />
    </>
  );
}

function MeetingItem({ item }: { item: Extract<PlanItem, { kind: 'favorable' | 'risky' }> }) {
  const m = item.meeting;
  const favorable = item.kind === 'favorable';
  return (
    <>
      <h3 className="text-[15px] font-medium">
        {openingNameRu(m.name)} — {favorable ? 'ваша зона' : 'зона риска'}
      </h3>
      <p className="text-sm text-muted">
        Вы {percent(m.me.score)} в {inGamesLabel(m.me.games)} · соперник {percent(m.opponent.score)}{' '}
        в {inGamesLabel(m.opponent.games)}
      </p>
      <p className="text-sm text-stone-700">
        {favorable ? 'Пойдёт сюда — играйте уверенно.' : 'Освежите линии или уходите раньше.'}
      </p>
      <EvidenceLinks examples={m.opponent.examples} />
    </>
  );
}

function PrepareItem({ item }: { item: Extract<PlanItem, { kind: 'prepare' }> }) {
  const last = item.line.moves.at(-1);
  return (
    <>
      <h3 className="text-[15px] font-medium">
        Ожидаемая линия: <span>{figurine(formatLine(item.line.moves.map((m) => m.san)))}</span>
      </h3>
      {last && (
        <p className="text-sm text-muted">
          Дошли {gamesLabel(last.me.games)} у вас · {gamesLabel(last.opponent.games)} у соперника
        </p>
      )}
      <p className="text-sm text-stone-700">{figurineText(lineEndText(item.line))}</p>
    </>
  );
}

function Item({ item }: { item: PlanItem }) {
  switch (item.kind) {
    case 'steer':
      return <SteerItem item={item} />;
    case 'favorable':
    case 'risky':
      return <MeetingItem item={item} />;
    case 'prepare':
      return <PrepareItem item={item} />;
  }
}

/** Главная карточка: 3–5 конкретных пунктов на партию, у каждого — партии-доказательства. */
export function GamePlanCard({ plan }: { plan: PlanItem[] }) {
  return (
    <Panel icon="target" iconClass="text-felt" title="План на партию">
      {plan.length === 0 ? (
        <NoData>
          Явных зацепок нет: общих линий мало. Посмотрите ожидаемую линию и общие дебюты.
        </NoData>
      ) : (
        <ol className="-my-3 divide-y divide-stone-200">
          {plan.map((item, i) => (
            <li key={i} className="grid grid-cols-[20px_1fr] gap-x-3 py-3">
              <span
                className={cn(
                  'pt-0.5 text-sm tabular-nums',
                  i === 0 ? 'font-semibold text-felt' : 'text-muted',
                )}
              >
                {i + 1}
              </span>
              <div className="grid gap-1">
                <Item item={item} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
