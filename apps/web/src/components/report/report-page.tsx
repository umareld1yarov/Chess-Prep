import { Suspense } from 'react';
import Link from 'next/link';
import { MyGame } from '@/components/me/my-game';
import { parseLimit, parseView } from '@/components/me/views';
import { parseGameId } from '@/lib/training-focus';
import { OpponentGame } from '@/components/opponent/opponent-game';
import { getSavedAccounts } from '@/lib/auth';
import { accountsToQuery, parseQuery } from '@/lib/load-report';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { SearchForm } from './search-form';
import { WhatYouGet } from './what-you-get';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function ReportSkeleton({ perspective }: { perspective: Perspective }) {
  return (
    <div className="grid gap-6" aria-busy="true">
      <p className="text-sm text-muted">{PERSPECTIVE_TEXT[perspective].loading}</p>
      <div className="h-10 w-1/3 animate-pulse rounded-lg bg-stone-100" />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="h-80 animate-pulse rounded-xl bg-stone-100" />
        <div className="h-80 animate-pulse rounded-xl bg-stone-100" />
      </div>
    </div>
  );
}

/**
 * Общая страница «форма с никами → дашборд» для своей игры (MyGame) и для соперника
 * (OpponentGame). Без ников — заголовок, пояснение и форма.
 */
export async function ReportPage({
  perspective,
  searchParams,
}: {
  perspective: Perspective;
  searchParams: SearchParams;
}) {
  const text = PERSPECTIVE_TEXT[perspective];
  const raw = await searchParams;
  let parsed = parseQuery(raw);
  // «Моя игра» без ников в адресе — берём сохранённые аккаунты вошедшего пользователя.
  if (perspective === 'self' && parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: accountsToQuery(saved) };
  }
  const query = parsed.kind === 'empty' ? undefined : parsed.query;
  const self = perspective === 'self';
  const limit = parseLimit(raw.last);
  const view = parseView(raw.view);
  const game = parseGameId(raw.game);

  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-8 sm:py-10">
      {/* С отчётом у дашборда своя шапка — с аккаунтами и выбором периода. */}
      {parsed.kind !== 'ok' && (
        <section className="grid max-w-3xl gap-6">
          <header className="grid gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{text.title}</h1>
            <p className="text-muted">{text.intro}</p>
            {self && parsed.kind === 'empty' && (
              <p className="text-sm text-muted">
                <Link href="/account" className="text-felt underline-offset-2 hover:underline">
                  Сохраните свои ники
                </Link>{' '}
                — и отчёт будет открываться сразу и на телефоне, и на компьютере.
              </p>
            )}
          </header>
          <div className="rounded-xl border border-stone-200 bg-sheet p-5">
            <SearchForm query={query} perspective={perspective} />
          </div>
          {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
          {parsed.kind === 'empty' && <WhatYouGet perspective={perspective} />}
        </section>
      )}

      {parsed.kind === 'ok' && (
        <Suspense
          key={JSON.stringify({ q: parsed.query, limit, view })}
          fallback={<ReportSkeleton perspective={perspective} />}
        >
          {self ? (
            <MyGame
              accounts={parsed.accounts}
              {...(limit && { limit })}
              {...(view && { view })}
              {...(game && { game })}
            />
          ) : (
            <OpponentGame
              accounts={parsed.accounts}
              {...(limit && { limit })}
              {...(view && { view })}
            />
          )}
        </Suspense>
      )}
    </main>
  );
}
