import type { Metadata } from 'next';
import type { SearchParams } from '@/components/report/report-page';
import { OpeningsIndex } from '@/components/openings/openings-index';

export const metadata: Metadata = { title: 'Дебюты — Chess Prep' };

/** Ники из адреса — чтобы на странице дебюта были видны свои партии. */
function accountQuery(params: Record<string, string | string[] | undefined>): string {
  const q = new URLSearchParams();
  for (const key of ['lichess', 'chesscom']) {
    const v = params[key];
    if (typeof v === 'string' && v) q.set(key, v);
  }
  return q.toString();
}

export default async function OpeningsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const style = params.style === 'attack' || params.style === 'solid' ? params.style : null;
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Дебюты</h1>
        <p className="max-w-2xl text-muted">
          Не заучивать ходы, а понимать: зачем каждый ход, какой план и когда дебют работает.
          Выберите стиль — и 2–3 дебюта под него.
        </p>
      </header>
      <OpeningsIndex style={style} query={accountQuery(params)} />
    </main>
  );
}
