import type { OpeningStat } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ofGamesLabel, percent } from '@/lib/format';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { EvidenceLinks } from './evidence-links';
import { ResultBar } from './result-bar';

const MAX_ROWS = 8;

interface Props {
  openings: OpeningStat[];
  games: number;
  perspective: Perspective;
}

export function OpeningsCard({ openings, games, perspective }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Дебюты</CardTitle>
        <CardDescription>
          На основе {ofGamesLabel(games)}. Доля учитывает свежесть: недавние партии весят больше.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="py-2 pr-3 font-normal">Дебют</th>
              <th className="py-2 pr-3 font-normal">Доля</th>
              <th className="py-2 pr-3 font-normal">Партий</th>
              <th className="py-2 pr-3 font-normal">
                {PERSPECTIVE_TEXT[perspective].resultColumn}
              </th>
              <th className="py-2 font-normal">Примеры</th>
            </tr>
          </thead>
          <tbody>
            {openings.slice(0, MAX_ROWS).map((o) => (
              <tr key={o.name} className="border-t border-stone-100 align-middle">
                <td className="py-2.5 pr-3">
                  <div className="font-medium">{o.name}</div>
                  {o.variations.length > 0 && (
                    <div className="text-xs text-muted">
                      {o.variations.map((v) => `${v.name} (${v.games})`).join(' · ')}
                    </div>
                  )}
                </td>
                <td className="py-2.5 pr-3 tabular-nums">{percent(o.share)}</td>
                <td className="py-2.5 pr-3 tabular-nums">{o.stats.games}</td>
                <td className="py-2.5 pr-3">
                  <ResultBar stats={o.stats} />
                </td>
                <td className="py-2.5">
                  <EvidenceLinks examples={o.stats.examples} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
