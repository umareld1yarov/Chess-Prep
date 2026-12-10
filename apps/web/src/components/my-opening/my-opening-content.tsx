import Link from 'next/link';
import { habitCheck, myOpeningDetail, type Color, type PlayerAccount } from '@chess-prep/engine';
import { Panel } from '@/components/me/panel';
import { GuideBot } from '@/components/openings/guide-bot';
import { LineViewer } from '@/components/openings/line-viewer';
import { MistakeList } from '@/components/report/mistake-list';
import { GUIDES } from '@/content/openings';
import { percent, plural } from '@/lib/format';
import { lastRating } from '@/lib/last-rating';
import { loadReport } from '@/lib/load-report';
import { OPENING_MIN_GAMES } from '@/lib/openings-merge';
import { DebutGames } from './debut-games';
import { RepeatedMistakes } from './repeated-mistakes';
import { fenBefore, lineComment, WeakMovesNote } from './weak-moves-note';

const LINK =
  'inline-flex w-fit items-center rounded-lg border border-stone-200 bg-sheet px-4 py-2 text-sm font-medium hover:bg-stone-50';
const SHOWN_GAMES = 10;
const SHOWN_MISTAKES = 8;

export async function MyOpeningContent({
  accounts,
  family,
  color,
  query,
}: {
  accounts: PlayerAccount[];
  family: string;
  color: Color;
  query: string;
}) {
  const { games } = await loadReport(accounts, 'self');
  const d = myOpeningDetail(games, accounts, family, color);
  const by = color === 'white' ? 'белыми' : 'чёрными';
  if (d.games === 0) {
    return <p className="text-stone-700">В ваших партиях {by} этого дебюта нет.</p>;
  }
  const guides = GUIDES.filter((g) => g.family === family && g.side === color);
  const withQuery = (path: string, extra: Record<string, string> = {}) => {
    const p = new URLSearchParams(query);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    const s = p.toString();
    return s ? `${path}?${s}` : path;
  };
  const firstWeak = d.line.findIndex((p) => p.weak);
  const now = Date.now();
  const checks = new Map(
    d.line.flatMap((p, ply) =>
      p.weak
        ? [
            [
              ply,
              habitCheck(games, accounts, { fen: fenBefore(d.line, ply), san: p.san, color }, now),
            ] as const,
          ]
        : [],
    ),
  );
  const errors = d.analyzed >= 3 ? d.mistakes.length / d.analyzed : null;
  const others = d.mistakes.filter(
    (m) => !d.repeated.some((r) => r.latest.gameId === m.gameId && r.latest.ply === m.ply),
  );
  return (
    <div className="grid gap-6">
      <section className="grid gap-2">
        <p className="text-[15px] text-stone-800">
          {d.games} {plural(d.games, ['партия', 'партии', 'партий'])} {by}
          {d.games < OPENING_MIN_GAMES
            ? ' — пока мало, чтобы судить о результате.'
            : `, набрано ${percent(d.points / d.games)} — обычно ${by} ${percent(d.baseline.points / d.baseline.games)}.`}
          {errors !== null &&
            ` Ошибок и зевков в дебюте — ${errors.toFixed(1).replace('.', ',')} за партию.`}
        </p>
        {guides.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {guides.map((g) => (
              <Link key={g.slug} href={withQuery(`/openings/${g.slug}`)} className={LINK}>
                Идеи и план: «{g.name}»
              </Link>
            ))}
          </div>
        )}
      </section>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <Panel icon="book" title="Ваша обычная линия">
            {d.line.length < 2 ? (
              <p className="text-sm text-stone-700">
                Партии расходятся с первых ходов — общей линии пока нет.
              </p>
            ) : (
              <>
                <WeakMovesNote
                  line={d.line}
                  checks={checks}
                  trainHref={withQuery('/train', { habits: '1' })}
                />
                <LineViewer
                  id="my-line"
                  moves={d.line.map((p) => p.san)}
                  comments={d.line.map((p) => lineComment(p, d.games))}
                  initialPly={firstWeak >= 0 ? firstWeak + 1 : 0}
                  orientation={color}
                  empty="Так обычно идут ваши партии в этом дебюте. Нажимайте → или стрелку на клавиатуре."
                />
                <p className="text-sm text-muted">Дальше ваши партии идут по-разному.</p>
              </>
            )}
          </Panel>
          <Panel icon="target" title="Практика">
            <div className="flex flex-wrap gap-2">
              <Link
                href={withQuery('/train', { opening: family, focus: 'opening' })}
                className={LINK}
              >
                Тренировать свои ошибки в этом дебюте
              </Link>
            </div>
            {d.line.length >= 2 && (
              <GuideBot
                moves={d.line.map((p) => p.san)}
                side={color}
                rating={lastRating(games, accounts)}
              />
            )}
          </Panel>
        </div>
        <div className="grid gap-6">
          <Panel icon="alert" iconClass="text-loss" title="Где вы ошибаетесь">
            {d.analyzed === 0 ? (
              <p className="text-sm text-stone-700">
                Эти партии ещё не разобраны движком. Откройте «Мою игру» — разбор начнётся сам.
              </p>
            ) : d.mistakes.length === 0 ? (
              <p className="text-sm text-stone-700">
                В {d.analyzed} разобранных {plural(d.analyzed, ['партии', 'партиях', 'партиях'])}{' '}
                ошибок и зевков в дебюте нет — здесь вы играете уверенно.
              </p>
            ) : (
              <>
                {d.repeated.length > 0 && <RepeatedMistakes repeated={d.repeated.slice(0, 3)} />}
                {others.length > 0 && (
                  <div className="grid gap-2">
                    {d.repeated.length > 0 && (
                      <h3 className="text-sm font-semibold">Другие ошибки</h3>
                    )}
                    <MistakeList mistakes={others.slice(0, SHOWN_MISTAKES)} />
                  </div>
                )}
              </>
            )}
          </Panel>
          <Panel icon="user" title="Партии">
            <DebutGames games={d.recent.slice(0, SHOWN_GAMES)} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
