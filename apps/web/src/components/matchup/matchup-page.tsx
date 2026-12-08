import { Suspense } from 'react';
import type { PlayerAccount, RepertoireReport } from '@chess-prep/engine';
import { getSavedAccounts } from '@/lib/auth';
import { gamesLabel } from '@/lib/format';
import { loadMatchup, parseMatchupQuery } from '@/lib/load-matchup';
import type { QueryParams } from '@/lib/load-report';
import { TiltCard } from '../report/tilt-card';
import { MatchupForm } from './matchup-form';
import { MatchupView } from './matchup-view';

const PLATFORM_LABEL = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

function Player({ label, report }: { label: string; report: RepertoireReport }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className="text-lg font-semibold tracking-tight">
        {report.accounts.map((a) => `${a.username} (${PLATFORM_LABEL[a.platform]})`).join(' + ')}
      </div>
      <div className="text-sm text-muted">{gamesLabel(report.totalGames)}</div>
    </div>
  );
}

async function Matchup({ me, opponent }: { me: PlayerAccount[]; opponent: PlayerAccount[] }) {
  const data = await loadMatchup(me, opponent);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <Player label="Вы" report={data.me} />
        <span className="pb-6 text-muted">против</span>
        <Player label="Соперник" report={data.opponent} />
      </div>
      {data.errors.map((e) => (
        <p
          key={`${e.account.platform}:${e.account.username}`}
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {e.account.username} ({PLATFORM_LABEL[e.account.platform]}): {e.message}
        </p>
      ))}
      {data.sections.length === 0 ? (
        <p className="text-sm text-muted">
          Не нашли контроля времени, где вы играете одним цветом, а соперник — другим. Сравнивать
          пока нечего.
        </p>
      ) : (
        <>
          <MatchupView sections={data.sections} />
          {data.opponent.totalGames > 0 && (
            <TiltCard tilt={data.opponentTilt} perspective="opponent" />
          )}
        </>
      )}
    </div>
  );
}

function MatchupSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true">
      <p className="text-sm text-muted">Скачиваем партии обоих и ищем, где вы встретитесь…</p>
      <div className="h-8 w-2/3 animate-pulse rounded bg-stone-200" />
      <div className="h-64 animate-pulse rounded-xl bg-stone-200" />
    </div>
  );
}

export async function MatchupPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const parsed = parseMatchupQuery(await searchParams, await getSavedAccounts());
  const query = parsed.query;

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Я против соперника</h1>
        <p className="max-w-2xl text-muted">
          Введите свои ники и ники соперника — покажем, где встретятся ваши репертуары, кто сильнее
          в этих линиях, и соберём план на партию с доказательствами из реальных партий.
        </p>
      </header>

      <MatchupForm query={query} />

      {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
      {parsed.kind === 'ok' && (
        <Suspense key={JSON.stringify(parsed.query)} fallback={<MatchupSkeleton />}>
          <Matchup me={parsed.me} opponent={parsed.opponent} />
        </Suspense>
      )}
    </main>
  );
}
