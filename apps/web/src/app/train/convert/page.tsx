import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import type { SearchParams } from '@/components/report/report-page';
import { ConvertContent } from '@/components/convert/convert-content';
import { getSavedAccounts } from '@/lib/auth';
import { parseQuery } from '@/lib/load-report';

// Партии обычно уже в кеше, но первая выгрузка может занять до минуты.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Доведи до победы — Chess Prep' };

/** «Доведи до победы»: свои упущенные победы — доиграть против бота силы того соперника. */
export default async function ConvertPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  let parsed = parseQuery(params);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  const query = parsed.kind === 'ok' ? new URLSearchParams({ ...parsed.query }).toString() : '';
  const back = `/train${query ? `?${query}` : ''}`;
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <Link href={back} className="w-fit text-sm text-felt hover:text-felt-dark">
          ← Тренировка
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Доведи до победы</h1>
        <p className="max-w-2xl text-muted">
          Позиции из ваших партий, где был выигрыш, а партия кончилась ничьей или поражением.
          Доиграйте их до победы против бота силы того соперника.
        </p>
      </header>
      {parsed.kind === 'ok' ? (
        <Suspense
          key={JSON.stringify(parsed.accounts)}
          fallback={<p className="text-sm text-muted">Ищем ваши упущенные победы…</p>}
        >
          <ConvertContent accounts={parsed.accounts} back={back} />
        </Suspense>
      ) : (
        <p className="text-sm text-muted">
          Укажите свои ники в разделе{' '}
          <Link href="/train" className="text-felt hover:text-felt-dark">
            «Тренировка»
          </Link>
          .
        </p>
      )}
    </main>
  );
}
