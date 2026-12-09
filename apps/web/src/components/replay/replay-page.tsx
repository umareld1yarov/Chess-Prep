import Link from 'next/link';
import { Suspense } from 'react';
import { parseQuery, type QueryParams } from '@/lib/load-report';
import { parseReplayParams } from '@/lib/replay-params';
import { ReplayContent } from './replay-content';

/** «Переиграть с этого момента»: своя партия с позиции перед ошибкой против бота силы соперника. */
export async function ReplayPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const params = await searchParams;
  const parsed = parseQuery(params);
  const wanted = parseReplayParams(params);
  const back = parsed.kind === 'ok' ? `/me?${new URLSearchParams({ ...parsed.query })}` : '/me';
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <Link href={back} className="w-fit text-sm text-felt hover:text-felt-dark">
          ← Моя игра
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Переиграть с этого момента
        </h1>
      </header>
      {parsed.kind === 'ok' && wanted.gameId ? (
        <Suspense fallback={<p className="text-sm text-muted">Открываем партию…</p>}>
          <ReplayContent accounts={parsed.accounts} gameId={wanted.gameId} ply={wanted.ply} />
        </Suspense>
      ) : (
        <p className="text-sm text-muted">
          Партия не указана. Выберите момент в разделе{' '}
          <Link href={back} className="text-felt hover:text-felt-dark">
            «Моя игра»
          </Link>
          .
        </p>
      )}
    </main>
  );
}
