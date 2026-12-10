import { Suspense } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import { meHref } from '@/components/me/views';
import { TiltPanel } from '@/components/me/tilt-panel';
import { PunishPanel } from '@/components/opponent/punish-panel';
import { getSavedAccounts } from '@/lib/auth';
import { loadMatchup, parseMatchupQuery, type MatchupQuery } from '@/lib/load-matchup';
import type { QueryParams } from '@/lib/load-report';
import { MatchupForm } from './matchup-form';
import { MatchupHeader } from './matchup-header';
import { MatchupView } from './matchup-view';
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
      {data.sections.length === 0 ? (
        <p className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-muted">
          Не нашли контроля времени, где вы играете одним цветом, а соперник — другим. Сравнивать
          пока нечего.
        </p>
      ) : (
        <MatchupView
          sections={data.sections}
          {...(query.opponent && { opponentQuery: query.opponent })}
          {...(query.me && { meQuery: query.me })}
          aside={
            data.opponent.totalGames > 0 &&
            tiltHref && (
              <div className="grid content-start gap-4">
                <TiltPanel tilt={data.opponentTilt} moreHref={tiltHref} perspective="opponent" />
                <PunishPanel gifts={data.gifts.opponent} mine={data.gifts.me} />
              </div>
            )
          }
        />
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
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Я против соперника</h1>
          <p className="max-w-2xl text-muted">
            Свои ники и ники соперника — и план на партию по реальным партиям обоих.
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
