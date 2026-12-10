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
      <h3 className="text-[15px] font-medium">{where}</h3>
      <p className="text-sm leading-relaxed text-stone-700">
        Соперник набирает тут <b className="text-loss">{percent(w.stats.score)}</b> в{' '}
        {inGamesLabel(w.stats.games)}, обычно — {percent(w.baseline)}.{' '}
        {item.youPlayIt
          ? 'Вы уже играете так — остаётся освежить линию.'
          : 'Вы так обычно не играете — подготовьте эту линию заранее.'}
      </p>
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
      <p className="text-sm leading-relaxed text-stone-700">
        Вы набираете {percent(m.me.score)} в {inGamesLabel(m.me.games)}, соперник —{' '}
        {percent(m.opponent.score)} в {inGamesLabel(m.opponent.games)}. С поправкой на обычный
        уровень каждого перевес {favorable ? 'у вас' : 'у соперника'}.{' '}
        {favorable
          ? 'Если партия пойдёт сюда — играйте уверенно.'
          : 'Освежите линии или уходите из этого дебюта раньше.'}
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
      <p className="text-sm leading-relaxed text-stone-700">
        {last && `До этой позиции дошли ${gamesLabel(last.me.games)} у вас и `}
        {last && `${gamesLabel(last.opponent.games)} у соперника. `}
        {figurineText(lineEndText(item.line))}
      </p>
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
