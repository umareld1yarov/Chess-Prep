import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { PlayerAccount } from '@chess-prep/engine';
import { Icon } from '@/components/icons';
import { FocusTabs } from '@/components/training/focus-tabs';
import { TrainingSessionView } from '@/components/training/training-session';
import { TrainingStats } from '@/components/training/training-stats';
import { getSavedAccounts } from '@/lib/auth';
import { parseQuery } from '@/lib/load-report';
import { loadTraining } from '@/lib/load-training';
import { openingNameRu } from '@/lib/opening-names';
import { FOCUS_LABEL, parseFocus, parseOpening, type TrainingFocus } from '@/lib/training-focus';
import type { SearchParams } from '@/components/report/report-page';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Тренировка — Chess Prep' };

const LINK = 'text-felt underline-offset-2 hover:underline';
const CARD = 'rounded-xl border border-stone-200 bg-sheet';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

async function Training({
  accounts,
  focus,
  opening,
  baseQuery,
}: {
  accounts: PlayerAccount[];
  focus?: TrainingFocus;
  opening?: string;
  /** Ники из адреса — без темы и дебюта. */
  baseQuery: string;
}) {
  const { session, counts, totalGames, analyzedGames, signedIn, errors } = await loadTraining(
    accounts,
    focus,
    opening,
  );
  const tabsQuery = new URLSearchParams(baseQuery);
  if (opening) tabsQuery.set('opening', opening);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
      <aside className="contents lg:sticky lg:top-6 lg:grid lg:gap-6">
        <div className="min-w-0 lg:rounded-xl lg:border lg:border-stone-200 lg:bg-sheet lg:p-3">
          <FocusTabs current={focus} counts={counts} baseQuery={tabsQuery.toString()} />
        </div>
        <div className="order-last min-w-0 lg:order-none">
          <TrainingStats session={session} analyzedGames={analyzedGames} totalGames={totalGames} />
        </div>
      </aside>

      <section className={`${CARD} grid gap-5 p-5`}>
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Icon name="target" className="h-[18px] w-[18px] text-muted" />
          <h2 className="text-base font-semibold">
            {focus ? capitalize(FOCUS_LABEL[focus]) : 'Все позиции'}
          </h2>
          {opening && (
            <p className="ml-auto flex items-center gap-2 text-sm text-muted">
              Дебют: <span className="text-ink">{openingNameRu(opening)}</span>
              <Link href={`/train?${baseQuery}`} className={LINK}>
                Все дебюты
              </Link>
            </p>
          )}
        </header>
        {errors.map((e) => (
          <p key={e.account.platform} className="text-sm text-loss">
            {e.message}
          </p>
        ))}
        {session.items.length > 0 ? (
          <TrainingSessionView
            key={session.items.map((p) => p.id).join()}
            items={session.items}
            signedIn={signedIn}
            step={focus === 'check' || focus === 'idea' ? focus : undefined}
          />
        ) : (
          <p className="text-[15px] text-stone-700">
            {session.total === 0 && focus
              ? `Позиций по теме «${FOCUS_LABEL[focus]}» пока нет — выберите другую тему.`
              : session.total === 0
                ? 'Пока нечего тренировать: позиции появятся, когда партии будут разобраны движком.'
                : 'На сегодня всё повторено. Следующие позиции вернутся позже — загляните завтра.'}
          </p>
        )}
        {!signedIn && (
          <p className="border-t border-stone-200 pt-4 text-sm text-muted">
            <Link href="/login" className={LINK}>
              Войдите
            </Link>
            , чтобы прогресс сохранялся и позиции возвращались на повторение.
          </p>
        )}
      </section>
    </div>
  );
}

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
        <p className={`${CARD} p-5 text-[15px]`}>
          <Link href="/account" className={LINK}>
            Сохраните свои ники
          </Link>{' '}
          или откройте тренировку из раздела{' '}
          <Link href="/me" className={LINK}>
            «Моя игра»
          </Link>
          .
        </p>
      )}
      {parsed.kind === 'ok' && (
        <Suspense
          key={JSON.stringify([parsed.accounts, focus, opening])}
          fallback={<TrainingSkeleton />}
        >
          <Training
            accounts={parsed.accounts}
            focus={focus}
            opening={opening}
            baseQuery={allParams.toString()}
          />
        </Suspense>
      )}
    </main>
  );
}
