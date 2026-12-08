import type { PlanItem } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatLine, gamesLabel, inGamesLabel, percent } from '@/lib/format';
import { lineEndText } from '@/lib/matchup-text';
import { EvidenceLinks } from '../report/evidence-links';
import { openingNameRu } from '@/lib/opening-names';

function SteerItem({ item }: { item: Extract<PlanItem, { kind: 'steer' }> }) {
  const w = item.weakness;
  const where =
    w.kind === 'line' ? (
      <>
        Ведите в линию <span className="font-mono">{formatLine(w.moves)}</span>
      </>
    ) : (
      <>Ведите в дебют «{openingNameRu(w.name ?? '')}»</>
    );
  return (
    <>
      <div className="font-medium">{where}</div>
      <div className="text-sm">
        Соперник набирает тут <b className="text-loss">{percent(w.stats.score)}</b> в{' '}
        {inGamesLabel(w.stats.games)}, обычно — {percent(w.baseline)}.{' '}
        {item.youPlayIt
          ? 'Вы уже играете так — остаётся освежить линию.'
          : 'Вы так обычно не играете — подготовьте эту линию заранее.'}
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
      <div className="font-medium">
        {openingNameRu(m.name)} — {favorable ? 'ваша зона' : 'зона риска'}
      </div>
      <div className="text-sm">
        Вы набираете {percent(m.me.score)} в {inGamesLabel(m.me.games)}, соперник —{' '}
        {percent(m.opponent.score)} в {inGamesLabel(m.opponent.games)}. С поправкой на обычный
        уровень каждого перевес {favorable ? 'у вас' : 'у соперника'}.{' '}
        {favorable
          ? 'Если партия пойдёт сюда — играйте уверенно.'
          : 'Освежите линии или уходите из этого дебюта раньше.'}
      </div>
      <EvidenceLinks examples={m.opponent.examples} />
    </>
  );
}

function PrepareItem({ item }: { item: Extract<PlanItem, { kind: 'prepare' }> }) {
  const last = item.line.moves.at(-1);
  return (
    <>
      <div className="font-medium">
        Ожидаемая линия:{' '}
        <span className="font-mono">{formatLine(item.line.moves.map((m) => m.san))}</span>
      </div>
      <div className="text-sm">
        {last && `До этой позиции дошли ${gamesLabel(last.me.games)} у вас и `}
        {last && `${gamesLabel(last.opponent.games)} у соперника. `}
        {lineEndText(item.line)}
      </div>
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
    <Card className="border-felt">
      <CardHeader>
        <CardTitle>План на партию</CardTitle>
        <CardDescription>
          Собран из ваших партий и партий соперника. Каждый пункт — с выборкой и ссылками на партии.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {plan.length === 0 ? (
          <p className="text-sm text-muted">
            Явных зацепок нет: общих линий мало. Посмотрите ожидаемую линию и общие дебюты ниже.
          </p>
        ) : (
          <ol className="grid list-decimal gap-4 pl-5">
            {plan.map((item, i) => (
              <li key={i} className="grid gap-1 pl-1">
                <Item item={item} />
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
