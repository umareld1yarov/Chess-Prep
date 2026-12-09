import Link from 'next/link';
import { Suspense } from 'react';
import { buildOpponentBook, type PlayerAccount } from '@chess-prep/engine';
import { drillSections, parseDrillParams, pickSection } from '@/lib/drill';
import { COLOR_LABEL, gamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import { loadGames } from '@/lib/games';
import { parseQuery, type QueryParams, type ReportQuery } from '@/lib/load-report';
import { DrillPicker } from './drill-picker';
import { OpeningDrill } from './opening-drill';

const OPPOSITE = { white: 'black', black: 'white' } as const;

async function Drill({
  accounts,
  query,
  wanted,
}: {
  accounts: PlayerAccount[];
  query: ReportQuery;
  wanted: ReturnType<typeof parseDrillParams>;
}) {
  const { games, errors } = await loadGames(accounts, AbortSignal.timeout(55_000));
  const sections = drillSections(games, accounts);
  const section = pickSection(sections, wanted);
  const name = accounts.map((a) => a.username).join(' + ');
  if (!section) {
    return (
      <p className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-muted">
        {errors[0]?.message ??
          'У соперника мало партий: ни в одном контроле нет хотя бы трёх партий одним цветом.'}
      </p>
    );
  }
  const book = buildOpponentBook(games, accounts, {
    color: OPPOSITE[section.myColor],
    timeClass: section.timeClass,
    now: Date.now(),
  });
  return (
    <div className="grid gap-4">
      <DrillPicker sections={sections} current={section} query={query} />
      <p className="max-w-3xl text-sm text-muted">
        {name} играет {COLOR_LABEL[OPPOSITE[section.myColor]].toLowerCase()} так же, как в своих
        партиях ({TIME_CLASS_LABEL[section.timeClass].toLowerCase()}, {gamesLabel(book.games)}):
        частые ходы — чаще, редкие — реже. Линия заканчивается там, где кончаются его партии: дальше
        он будет думать сам.
      </p>
      <OpeningDrill
        key={`${section.timeClass}-${section.myColor}`}
        book={book}
        myColor={section.myColor}
        opponentName={name}
      />
    </div>
  );
}

/** «Прогон дебюта»: сыграть начало партии против ходов соперника из его партий. */
export async function DrillPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const params = await searchParams;
  const parsed = parseQuery(params);
  const wanted = parseDrillParams(params);
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <Link
          href={parsed.kind === 'ok' ? `/vs?${new URLSearchParams({ ...parsed.query })}` : '/vs'}
          className="w-fit text-sm text-felt hover:text-felt-dark"
        >
          ← Я против соперника
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Прогон дебюта</h1>
        <p className="text-muted">
          {parsed.kind === 'ok'
            ? `Против ${parsed.accounts.map((a) => a.username).join(' + ')}: его настоящие ходы из партий`
            : 'Сыграйте начало партии против настоящих ходов соперника'}
        </p>
      </header>
      {parsed.kind === 'ok' ? (
        <Suspense
          key={JSON.stringify({ ...parsed.query, ...wanted })}
          fallback={<p className="text-sm text-muted">Собираем дебюты соперника…</p>}
        >
          <Drill accounts={parsed.accounts} query={parsed.query} wanted={wanted} />
        </Suspense>
      ) : (
        <p className="text-sm text-muted">
          {parsed.kind === 'invalid' ? `${parsed.message}. ` : ''}Укажите соперника в разделе{' '}
          <Link href="/vs" className="text-felt hover:text-felt-dark">
            «Я против соперника»
          </Link>{' '}
          или{' '}
          <Link href="/" className="text-felt hover:text-felt-dark">
            «Соперник»
          </Link>
          .
        </p>
      )}
    </main>
  );
}
