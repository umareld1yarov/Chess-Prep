import Link from 'next/link';
import type { OpeningStat } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { gamesLabel, ofGamesLabel, percent } from '@/lib/format';
import { openingNameRu } from '@/lib/opening-names';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { EvidenceLinks } from './evidence-links';
import { ResultBar } from './result-bar';

const MAX_ROWS = 8;
const LINK = 'text-ink underline underline-offset-2';

interface Props {
  openings: OpeningStat[];
  games: number;
  perspective: Perspective;
  /** «Моя игра»: тренировка своих позиций; у соперника — нет. */
  trainHref?: string;
}

const perGame = (x: number) => x.toFixed(1).replace('.', ',');

/** Тренировка позиций из этого дебюта: только ошибки в фазе дебюта. */
function openingTrainHref(trainHref: string, name: string): string {
  const [path, query = ''] = trainHref.split('?');
  const params = new URLSearchParams(query);
  params.set('focus', 'opening');
  params.set('opening', name);
  return `${path}?${params.toString()}`;
}

/** Простой вывод: в каком дебюте больше всего ошибок до 10-го хода. */
function worstOpening(openings: OpeningStat[]): OpeningStat | null {
  const rated = openings.filter(
    (o) => o.openingErrors.perGame !== null && o.openingErrors.errors > 0,
  );
  rated.sort((a, b) => (b.openingErrors.perGame ?? 0) - (a.openingErrors.perGame ?? 0));
  return rated[0] ?? null;
}

export function OpeningsCard({ openings, games, perspective, trainHref }: Props) {
  const self = perspective === 'self';
  const worst = worstOpening(openings);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Дебюты</CardTitle>
        <CardDescription>
          На основе {ofGamesLabel(games)}. Доля учитывает свежесть: недавние партии весят больше.
          «Ошибки в дебюте» — ошибки и зевки до 10-го хода по разбору Stockfish.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 overflow-x-auto">
        {worst && (
          <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {self ? 'Больше всего ошибок в дебюте у вас' : 'Соперник чаще всего ошибается'} в{' '}
            <b>«{openingNameRu(worst.name)}»</b>: {perGame(worst.openingErrors.perGame ?? 0)} за
            партию ({gamesLabel(worst.openingErrors.analyzedGames)}).{' '}
            {self && trainHref && (
              <Link href={openingTrainHref(trainHref, worst.name)} className={LINK}>
                Тренировать эти позиции
              </Link>
            )}
          </p>
        )}
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="py-2 pr-3 font-normal">Дебют</th>
              <th className="py-2 pr-3 font-normal">Доля</th>
              <th className="py-2 pr-3 font-normal">Партий</th>
              <th className="py-2 pr-3 font-normal">
                {PERSPECTIVE_TEXT[perspective].resultColumn}
              </th>
              <th className="py-2 pr-3 font-normal">Ошибки в дебюте</th>
              <th className="py-2 font-normal">Примеры</th>
            </tr>
          </thead>
          <tbody>
            {openings.slice(0, MAX_ROWS).map((o) => (
              <tr key={o.name} className="border-t border-stone-100 align-middle">
                <td className="py-2.5 pr-3">
                  <div className="font-medium">{openingNameRu(o.name)}</div>
                  {o.variations.length > 0 && (
                    <div className="text-xs text-muted">
                      {o.variations.map((v) => `${openingNameRu(v.name)} (${v.games})`).join(' · ')}
                    </div>
                  )}
                </td>
                <td className="py-2.5 pr-3 tabular-nums">{percent(o.share)}</td>
                <td className="py-2.5 pr-3 tabular-nums">{o.stats.games}</td>
                <td className="py-2.5 pr-3">
                  <ResultBar stats={o.stats} />
                </td>
                <td className="py-2.5 pr-3 tabular-nums">
                  {o.openingErrors.perGame === null ? (
                    <span className="text-muted" title="Мало партий, разобранных движком">
                      —
                    </span>
                  ) : (
                    <>
                      {perGame(o.openingErrors.perGame)}
                      <span className="text-xs text-muted"> за партию</span>
                      {self && trainHref && o.openingErrors.errors > 0 && (
                        <div>
                          <Link
                            href={openingTrainHref(trainHref, o.name)}
                            className="text-xs text-muted underline underline-offset-2 hover:text-ink"
                          >
                            тренировать
                          </Link>
                        </div>
                      )}
                    </>
                  )}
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
