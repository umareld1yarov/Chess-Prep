import Link from 'next/link';
import { Suspense } from 'react';
import type { MatchupSection, PlayerAccount } from '@chess-prep/engine';
import { AnalyzeButton } from '@/components/report/analyze-button';
import { drillHref, withMe } from '@/lib/drill';
import { prepKey } from '@/lib/prep-progress';
import { getAdminDb } from '@/lib/supabase/server';
import { meHref } from '@/components/me/views';
import { TiltPanel } from '@/components/me/tilt-panel';
import { PunishPanel } from '@/components/opponent/punish-panel';
import { getSavedAccounts } from '@/lib/auth';
import { loadMatchup, parseMatchupQuery, type MatchupQuery } from '@/lib/load-matchup';
import type { QueryParams } from '@/lib/load-report';
import { MatchupForm } from './matchup-form';
import { MatchupHeader } from './matchup-header';
import { PrepSteps } from './prep-steps';
import { PrepView } from './prep-view';
import { WhatYouGet } from '@/components/report/what-you-get';

const PLATFORM_LABEL = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

async function Matchup({
  me,
  opponent,
  query,
}: {
  me: PlayerAccount[];
  opponent: PlayerAccount[];
  query: MatchupQuery;
}) {
  const data = await loadMatchup(me, opponent);
  const tiltHref = query.opponent && meHref({ query: query.opponent, path: '/' }, { view: 'tilt' });
  const drillQuery = query.opponent && withMe(query.opponent, query.me);
  // Партия с двойником — там, где у вас обоих больше всего партий.
  const sample = (s: MatchupSection) => Math.min(s.myGames, s.opponentGames);
  const busiest = [...data.sections].sort((a, b) => sample(b) - sample(a))[0];
  const gameHref = drillQuery ? drillHref(drillQuery, busiest, 'game') : null;
  const punishHref = `/vs/punish?${new URLSearchParams({ ...query.opponent, ...withMe({}, query.me) }).toString()}`;
  const steps = {
    prepKey: prepKey(opponent),
    punishHref,
    punishCount: data.punish.count,
    habit: data.punish.habit,
    gameHref,
  };
  const { total, analyzed } = data.opponentGames;
  return (
    <div className="grid gap-6">
      {data.errors.map((e) => (
        <p
          key={`${e.account.platform}:${e.account.username}`}
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {e.account.username} ({PLATFORM_LABEL[e.account.platform]}): {e.message}
        </p>
      ))}
      <PrepSteps {...steps} position="readiness" />
      {getAdminDb() && query.opponent && analyzed < total && (
        <AnalyzeButton
          perspective="opponent"
          query={query.opponent}
          analyzed={analyzed}
          total={total}
        />
      )}
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">1. План на партию</h2>
        {data.sections.length === 0 ? (
          <p className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-muted">
            Не нашли контроля, где вы играете одним цветом, а он — другим. Сравнивать пока нечего.
          </p>
        ) : (
          <PrepView
            sections={data.sections}
            {...(query.opponent && { opponentQuery: query.opponent })}
            {...(query.me && { meQuery: query.me })}
          />
        )}
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">2. Потренируйтесь против него</h2>
        <PrepSteps {...steps} position="steps" />
      </section>
      {data.opponent.totalGames > 0 && tiltHref && (
        <section className="grid gap-3">
          <h2 className="text-lg font-semibold">Ещё о сопернике</h2>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <PunishPanel gifts={data.gifts.opponent} mine={data.gifts.me} />
            <TiltPanel tilt={data.opponentTilt} moreHref={tiltHref} perspective="opponent" />
          </div>
          <Link
            href={`/?${new URLSearchParams({ ...query.opponent }).toString()}`}
            className="w-fit text-sm font-medium text-felt hover:underline"
          >
            Полный отчёт о сопернике →
          </Link>
        </section>
      )}
    </div>
  );
}

function MatchupSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true">
      <p className="text-sm text-muted">Скачиваем партии обоих и ищем, где вы встретитесь…</p>
      <div className="h-9 w-80 max-w-full animate-pulse rounded-lg bg-stone-200" />
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="h-72 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-72 animate-pulse rounded-xl bg-stone-200" />
      </div>
    </div>
  );
}

export async function MatchupPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const parsed = parseMatchupQuery(await searchParams, await getSavedAccounts());

  if (parsed.kind !== 'ok') {
    return (
      <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
        <header className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Подготовка к партии</h1>
          <p className="max-w-2xl text-muted">
            План по цветам, его ошибки как задачи и партия с его двойником.
          </p>
        </header>
        <div className="max-w-3xl rounded-xl border border-stone-200 bg-sheet p-5">
          <MatchupForm query={parsed.query} />
        </div>
        {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
        <div className="max-w-3xl">
          <WhatYouGet perspective="matchup" />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <MatchupHeader me={parsed.me} opponent={parsed.opponent} query={parsed.query} />
      <Suspense key={JSON.stringify(parsed.query)} fallback={<MatchupSkeleton />}>
        <Matchup me={parsed.me} opponent={parsed.opponent} query={parsed.query} />
      </Suspense>
    </main>
  );
}
