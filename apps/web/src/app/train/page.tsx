import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchForm } from '@/components/report/search-form';
import { TrainingContent } from '@/components/training/training-content';
import { getSavedAccounts } from '@/lib/auth';
import { parseQuery } from '@/lib/load-report';
import { parseFocus, parseGameId, parseOpening } from '@/lib/training-focus';
import type { SearchParams } from '@/components/report/report-page';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Тренировка — Chess Prep' };

const LINK = 'text-felt underline-offset-2 hover:underline';
const CARD = 'rounded-xl border border-stone-200 bg-sheet';

function TrainingSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]" aria-busy="true">
      <p className="text-sm text-muted lg:col-span-2">Собираем позиции из ваших ошибок…</p>
      <div className="hidden h-96 animate-pulse rounded-xl bg-stone-100 lg:block" />
      <div className="h-[560px] animate-pulse rounded-xl bg-stone-100" />
    </div>
  );
}

export default async function TrainPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const focus = parseFocus(params.focus);
  const opening = parseOpening(params.opening);
  const showAll = params.focus === 'all';
  const game = parseGameId(params.game);
  const week = params.week === '1';
  const habits = params.habits === '1';
  const allParams = new URLSearchParams();
  for (const key of ['lichess', 'chesscom']) {
    const value = params[key];
    if (typeof value === 'string') allParams.set(key, value);
  }
  let parsed = parseQuery(params);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Тренировка</h1>
        <p className="max-w-2xl text-muted">
          Позиции из ваших партий, где вы ошиблись. Найдите ход, который упустили.
        </p>
      </header>
      {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
      {parsed.kind === 'empty' && (
        <section className={`${CARD} grid gap-4 p-5`}>
          <p className="text-[15px] text-stone-700">
            Введите свои ники — позиции соберём из ваших же партий: каждый зевок и ошибка станут
            задачей «найдите ход лучше».
          </p>
          <SearchForm perspective="self" action="/train" submit="Собрать позиции" />
          <p className="text-sm text-muted">
            <Link href="/account" className={LINK}>
              Сохраните свои ники
            </Link>{' '}
            — и тренировка будет открываться сразу.
          </p>
        </section>
      )}
      {parsed.kind === 'ok' && (
        <Suspense
          key={JSON.stringify([parsed.accounts, focus, opening, showAll, game, week, habits])}
          fallback={<TrainingSkeleton />}
        >
          <TrainingContent
            accounts={parsed.accounts}
            focus={focus}
            opening={opening}
            showAll={showAll}
            {...(game && { game })}
            week={week}
            habits={habits}
            baseQuery={allParams.toString()}
          />
        </Suspense>
      )}
    </main>
  );
}
