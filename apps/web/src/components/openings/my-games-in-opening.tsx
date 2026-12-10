import Link from 'next/link';
import { playerColor, type Game, type PlayerAccount } from '@chess-prep/engine';
import type { OpeningGuide } from '@/content/openings';
import { DEFAULT_RATING } from '@/lib/drill';
import { percent, plural } from '@/lib/format';
import { loadReport } from '@/lib/load-report';
import { guideStats } from '@/lib/opening-guide-stats';
import { OPENING_MIN_GAMES } from '@/lib/openings-merge';
import { openingNameRu } from '@/lib/opening-names';
import { GuideBot } from './guide-bot';

const LINK =
  'inline-flex w-fit items-center rounded-lg border border-stone-200 bg-sheet px-4 py-2 text-sm font-medium hover:bg-stone-50';

/** Рейтинг игрока в самой свежей партии — бот примерно такой же силы. */
function lastRating(games: readonly Game[], accounts: readonly PlayerAccount[]): number {
  const latest = [...games].sort((a, b) => b.playedAt - a.playedAt);
  for (const g of latest) {
    const color = playerColor(g, accounts);
    const rating = color ? g[color].rating : undefined;
    if (rating) return rating;
  }
  return DEFAULT_RATING;
}

/** «Ваши партии в этом дебюте»: сколько, с каким результатом, ошибки и тренировка. */
export async function MyGamesInOpening({
  guide,
  accounts,
  query,
}: {
  guide: OpeningGuide;
  accounts: PlayerAccount[];
  query: string;
}) {
  const data = await loadReport(accounts, 'self');
  const s = guideStats(data.report, guide);
  const rating = lastRating(data.games, accounts);
  const params = new URLSearchParams(query);
  params.set('opening', guide.family);
  params.set('focus', 'opening');
  const family = openingNameRu(guide.family);
  return (
    <div className="grid gap-3">
      {s.games === 0 ? (
        <p className="text-sm text-stone-700">
          В ваших партиях {guide.side === 'white' ? 'белыми' : 'чёрными'} этого дебюта пока нет.
          Попробуйте его — и здесь появится, как он у вас идёт.
        </p>
      ) : (
        <>
          <p className="text-[15px] text-stone-700">
            {family}: {s.games} {plural(s.games, ['партия', 'партии', 'партий'])}{' '}
            {guide.side === 'white' ? 'белыми' : 'чёрными'}
            {s.games < OPENING_MIN_GAMES
              ? ' — пока мало, чтобы судить о результате.'
              : `, набрано ${percent(s.score)}${s.baseline !== null ? ` (обычно этим цветом — ${percent(s.baseline)})` : ''}.`}
            {s.variationGames ? ` Из них в этом варианте — не меньше ${s.variationGames}.` : ''}
          </p>
          {s.errorsPerGame !== null && (
            <p className="text-sm text-muted">
              Ошибок и зевков в дебюте — {s.errorsPerGame.toFixed(1).replace('.', ',')} за партию.
            </p>
          )}
          <Link href={`/train?${params.toString()}`} className={LINK}>
            Тренировать свои ошибки в этом дебюте
          </Link>
        </>
      )}
      <GuideBot moves={guide.line.map((m) => m.san)} side={guide.side} rating={rating} />
    </div>
  );
}
