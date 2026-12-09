import Link from 'next/link';
import { Suspense } from 'react';
import { parseDrillParams } from '@/lib/drill';
import { parseQuery, type QueryParams } from '@/lib/load-report';
import { DrillContent } from './drill-content';

/** «Сыграть с соперником»: прогон дебюта или партия целиком против его двойника. */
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
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Сыграть с соперником</h1>
        <p className="text-muted">
          {parsed.kind === 'ok'
            ? `Против ${parsed.accounts.map((a) => a.username).join(' + ')}: дебют — его настоящие ходы из партий`
            : 'Сыграйте против настоящих ходов соперника'}
        </p>
      </header>
      {parsed.kind === 'ok' ? (
        <Suspense
          key={JSON.stringify({ ...parsed.query, ...wanted })}
          fallback={<p className="text-sm text-muted">Собираем дебюты соперника…</p>}
        >
          <DrillContent accounts={parsed.accounts} query={parsed.query} wanted={wanted} />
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
