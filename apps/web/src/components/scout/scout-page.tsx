import Link from 'next/link';
import { Suspense } from 'react';
import { getSavedAccounts } from '@/lib/auth';
import { parseQuery, type QueryParams } from '@/lib/load-report';
import { ScoutContent } from './scout-content';

/** «Как вас будут готовить соперники»: ваша игра глазами того, кто готовится к вам. */
export async function ScoutPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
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
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Как вас будут готовить соперники
        </h1>
        <p className="max-w-3xl text-muted">
          Соперник откроет ваши партии — здесь или в Insights площадки — и увидит то же, что ниже:
          куда вас вести, на чём ловить и когда давить. Закройте эти дыры раньше него.
        </p>
      </header>
      {parsed.kind === 'ok' ? (
        <Suspense
          fallback={<p className="text-sm text-muted">Смотрим на ваши партии глазами соперника…</p>}
        >
          <ScoutContent accounts={parsed.accounts} />
        </Suspense>
      ) : (
        <p className="text-sm text-muted">
          {parsed.kind === 'invalid' ? `${parsed.message}. ` : ''}Откройте этот раздел из{' '}
          <Link href="/me" className="text-felt hover:text-felt-dark">
            «Моей игры»
          </Link>
          .
        </p>
      )}
    </main>
  );
}
