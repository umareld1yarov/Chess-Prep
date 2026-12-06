import type { OpeningWeakness } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatLine, inGamesLabel, percent } from '@/lib/format';
import { EvidenceLinks } from './evidence-links';

function WeaknessTitle({ weakness }: { weakness: OpeningWeakness }) {
  if (weakness.kind === 'opening') return <>Дебют {weakness.name}</>;
  return (
    <>
      После <span className="font-mono">{formatLine(weakness.moves)}</span>
    </>
  );
}

interface Props {
  weaknesses: OpeningWeakness[];
  insufficientData: boolean;
}

export function WeaknessesCard({ weaknesses, insufficientData }: Props) {
  return (
    <Card className="border-amber-300">
      <CardHeader>
        <CardTitle>Слабые места в дебюте</CardTitle>
        <CardDescription>
          Линии, куда вы можете направить партию и где соперник набирает заметно меньше обычного.
          Учитываются линии минимум из 5 партий; маленькие выборки поправлены к среднему.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {insufficientData ? (
          <p className="text-sm text-muted">Недостаточно данных, чтобы говорить о слабостях.</p>
        ) : weaknesses.length === 0 ? (
          <p className="text-sm text-muted">
            Явных слабых мест не нашли: в частых линиях соперник играет на своём среднем уровне.
          </p>
        ) : (
          <ul className="grid gap-3">
            {weaknesses.map((w) => (
              <li key={`${w.kind}:${w.name}:${w.moves.join(' ')}`} className="grid gap-1">
                <div className="font-medium">
                  <WeaknessTitle weakness={w} />
                </div>
                {w.kind === 'line' && w.name && <div className="text-xs text-muted">{w.name}</div>}
                <div className="text-sm">
                  Соперник набирает <b className="text-loss">{percent(w.stats.score)}</b> в{' '}
                  {inGamesLabel(w.stats.games)} (+{w.stats.wins} ={w.stats.draws} −{w.stats.losses}
                  ), обычно — {percent(w.baseline)}.
                </div>
                <EvidenceLinks examples={w.stats.examples} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
