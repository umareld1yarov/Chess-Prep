import type { PlayerAccount } from '@chess-prep/engine';
import type { MatchupQuery } from '@/lib/load-matchup';
import { MatchupForm } from './matchup-form';

const PLATFORM = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

function Nicks({ accounts, dot }: { accounts: PlayerAccount[]; dot: string }) {
  return (
    <span className="flex items-center gap-2 rounded-md px-2.5 py-1">
      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden />
      <span className="font-medium">{accounts.map((a) => a.username).join(' + ')}</span>
      <span className="text-muted">{accounts.map((a) => PLATFORM[a.platform]).join(', ')}</span>
    </span>
  );
}

/** Шапка: кто против кого и «Сменить» — форма с никами спрятана, пока не нужна. */
export function MatchupHeader({
  me,
  opponent,
  query,
}: {
  me: PlayerAccount[];
  opponent: PlayerAccount[];
  query: MatchupQuery;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Я против соперника</h1>
        <p className="text-muted">Где встретятся ваши репертуары и куда вести партию</p>
      </div>
      <details className="group relative max-w-full">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-sheet p-1 text-sm [&::-webkit-details-marker]:hidden">
          <Nicks accounts={me} dot="bg-felt" />
          <span className="px-1 text-muted">против</span>
          <Nicks accounts={opponent} dot="bg-loss" />
          <span className="rounded-md px-2.5 py-1 text-felt group-open:text-ink">Сменить</span>
        </summary>
        <div className="absolute top-full right-0 z-10 mt-2 w-[min(92vw,560px)] rounded-xl border border-stone-200 bg-raised p-4 shadow-lg">
          <MatchupForm query={query} />
        </div>
      </details>
    </header>
  );
}
