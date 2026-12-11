import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { punishPositions, type PlayerAccount } from '@chess-prep/engine';
import { PunishSession as Session } from '@/components/matchup/punish-session';
import { loadGames } from '@/lib/games';
import { ME_PREFIX } from '@/lib/load-matchup';
import { parseQuery, type QueryParams } from '@/lib/load-report';
import { prepKey } from '@/lib/prep-progress';
import { MOTIF_GROUP_HABIT } from '@/lib/prep-text';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Накажите его ошибки — Chess Prep' };

const LINK = 'w-fit text-sm text-felt hover:text-felt-dark';

async function PunishSession({ opponent, back }: { opponent: PlayerAccount[]; back: string }) {
  const { games } = await loadGames(opponent, AbortSignal.timeout(55_000));
  const set = punishPositions(games, opponent);
  if (set.positions.length === 0) {
    return (
      <p className="max-w-2xl rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-stone-700">
        В его разобранных партиях нет серьёзных ошибок, которые можно наказать. Разберите больше его
        партий на странице подготовки.
      </p>
    );
  }
  return (
    <div className="grid max-w-3xl gap-4">
      {set.habit && (
        <p className="text-sm text-stone-700">
          Сначала — его привычка: <b>{MOTIF_GROUP_HABIT[set.habit]}</b>.
        </p>
      )}
      <div className="rounded-xl border border-stone-200 bg-sheet p-4 sm:p-5">
        <Session items={set.positions} back={back} prepKey={prepKey(opponent)} />
      </div>
    </div>
  );
}

/**
 * «Накажите его ошибки»: позиции из партий соперника сразу после его серьёзной ошибки,
 * вы — за того, кто наказывает. Ответы не пишутся в вашу историю: это не ваши ошибки.
 */
export default async function PunishPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const params = await searchParams;
  const parsed = parseQuery(params);
  const back = `/vs?${new URLSearchParams(
    Object.entries(params).flatMap(([k, v]) =>
      typeof v === 'string' && (['lichess', 'chesscom'].includes(k) || k.startsWith(ME_PREFIX))
        ? [[k, v]]
        : [],
    ),
  ).toString()}`;
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <Link href={back} className={LINK}>
          ← Подготовка к партии
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Накажите его ошибки</h1>
        <p className="text-muted">Позиции из его партий: он только что ошибся — ваш ход.</p>
      </header>
      {parsed.kind === 'ok' ? (
        <Suspense
          key={JSON.stringify(parsed.accounts)}
          fallback={<p className="text-sm text-muted">Собираем позиции из его партий…</p>}
        >
          <PunishSession opponent={parsed.accounts} back={back} />
        </Suspense>
      ) : (
        <Link href="/vs" className={LINK}>
          Укажите соперника
        </Link>
      )}
    </main>
  );
}
