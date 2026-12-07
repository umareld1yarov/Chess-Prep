import type { Meeting } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { VERDICT_CLASS, VERDICT_LABEL } from '@/lib/matchup-text';
import { ResultBar } from '../report/result-bar';
import { openingNameRu } from '@/lib/opening-names';

const MAX_ROWS = 6;

/** Дебюты, которые есть в репертуаре обоих, и на чьей они стороне. */
export function MeetingsCard({ meetings }: { meetings: Meeting[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Где вы встретитесь</CardTitle>
        <CardDescription>
          Дебюты из репертуара обоих, от самых вероятных. Перевес считаем относительно обычного
          уровня каждого: соперники у вас разные, поэтому сырые проценты сравнивать нельзя.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {meetings.length === 0 ? (
          <p className="text-sm text-muted">Общих дебютов нет — ваши репертуары не пересекаются.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-2 pr-3 font-normal">Дебют</th>
                <th className="py-2 pr-3 font-normal">Вы</th>
                <th className="py-2 pr-3 font-normal">Соперник</th>
                <th className="py-2 font-normal">Итог</th>
              </tr>
            </thead>
            <tbody>
              {meetings.slice(0, MAX_ROWS).map((m) => (
                <tr key={m.name} className="border-t border-stone-100">
                  <td className="py-2.5 pr-3 font-medium">{openingNameRu(m.name)}</td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <ResultBar stats={m.me} />
                      <span className="text-xs text-muted">{m.me.games}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <ResultBar stats={m.opponent} />
                      <span className="text-xs text-muted">{m.opponent.games}</span>
                    </div>
                  </td>
                  <td className="py-2.5">
                    <span
                      className={cn(
                        'whitespace-nowrap rounded-full border px-2 py-0.5 text-xs',
                        VERDICT_CLASS[m.verdict],
                      )}
                    >
                      {VERDICT_LABEL[m.verdict]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
