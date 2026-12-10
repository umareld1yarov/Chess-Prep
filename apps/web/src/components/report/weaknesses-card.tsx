import type { OpeningWeakness } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatLine, inGamesLabel, percent } from '@/lib/format';
import { figurine } from '@/lib/figurine';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { EvidenceLinks } from './evidence-links';
import { openingNameRu } from '@/lib/opening-names';

function WeaknessTitle({ weakness }: { weakness: OpeningWeakness }) {
  if (weakness.kind === 'opening') return <>Дебют «{openingNameRu(weakness.name ?? '')}»</>;
  return (
    <>
      После <span className="font-mono">{figurine(formatLine(weakness.moves))}</span>
    </>
  );
}

/** Что делать со слабостью в своей игре: свой ход — пересмотреть, линию соперников — выучить. */
function SelfAdvice({ weakness }: { weakness: OpeningWeakness }) {
  const advice =
    weakness.kind === 'opening'
      ? 'Дебют целиком приносит мало очков — стоит разобрать типовые планы или сменить его.'
      : weakness.byPlayer
        ? 'Это ваш собственный выбор — посмотрите проигранные партии и подумайте о другом ходе.'
        : 'Сюда вас ведут соперники — выучите эту линию, тут теряются очки.';
  return <div className="text-xs font-medium text-amber-800">{advice}</div>;
}

interface Props {
  weaknesses: OpeningWeakness[];
  insufficientData: boolean;
  perspective: Perspective;
}

export function WeaknessesCard({ weaknesses, insufficientData, perspective }: Props) {
  const text = PERSPECTIVE_TEXT[perspective];
  return (
    <Card className="border-amber-300">
      <CardHeader>
        <CardTitle>{text.weaknessesTitle}</CardTitle>
        <CardDescription>
          {text.weaknessesHint} Учитываются линии минимум из 5 партий; маленькие выборки поправлены
          к среднему.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {insufficientData ? (
          <p className="text-sm text-muted">Недостаточно данных, чтобы говорить о слабостях.</p>
        ) : weaknesses.length === 0 ? (
          <p className="text-sm text-muted">
            Явных слабых мест не нашли: в частых линиях результат на обычном уровне.
          </p>
        ) : (
          <ul className="grid gap-3">
            {weaknesses.map((w) => (
              <li key={`${w.kind}:${w.name}:${w.moves.join(' ')}`} className="grid gap-1">
                <div className="font-medium">
                  <WeaknessTitle weakness={w} />
                </div>
                {w.kind === 'line' && w.name && (
                  <div className="text-xs text-muted">{openingNameRu(w.name)}</div>
                )}
                <div className="text-sm">
                  {text.scores} <b className="text-loss">{percent(w.stats.score)}</b> в{' '}
                  {inGamesLabel(w.stats.games)} (+{w.stats.wins} ={w.stats.draws} −{w.stats.losses}
                  ), обычно — {percent(w.baseline)}.
                </div>
                {perspective === 'self' && <SelfAdvice weakness={w} />}
                <EvidenceLinks examples={w.stats.examples} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
