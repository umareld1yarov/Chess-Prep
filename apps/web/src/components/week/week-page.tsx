import Link from 'next/link';
import { Suspense } from 'react';
import { getSavedAccounts } from '@/lib/auth';
import { parseQuery, type QueryParams } from '@/lib/load-report';
import { lastDaysRange } from '@/lib/week-text';
import { WeekContent } from './week-content';

/** «Итоги недели»: что было за последние 7 дней и что делать на следующей. */
export async function WeekPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const params = await searchParams;
  let parsed = parseQuery(params);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  const back = parsed.kind === 'ok' ? `/me?${new URLSearchParams({ ...parsed.query })}` : '/me';
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <Link href={back} className="w-fit text-sm text-felt hover:text-felt-dark">
          ← Моя игра
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Итоги недели</h1>
        <p className="text-muted">{lastDaysRange(Date.now())}: партии, тренировка и что дальше.</p>
      </header>
      {parsed.kind === 'ok' ? (
        <Suspense fallback={<p className="text-sm text-muted">Собираем вашу неделю…</p>}>
          <WeekContent accounts={parsed.accounts} />
        </Suspense>
      ) : (
        <p className="text-sm text-muted">
          {parsed.kind === 'invalid' ? `${parsed.message}. ` : ''}Откройте итоги из{' '}
          <Link href="/me" className="text-felt hover:text-felt-dark">
            «Моей игры»
          </Link>
          .
        </p>
      )}
    </main>
  );
}
