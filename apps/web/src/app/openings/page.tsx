import type { Metadata } from 'next';
import { Suspense } from 'react';
import type { SearchParams } from '@/components/report/report-page';
import { GuideGroups } from '@/components/openings/guide-groups';
import { PersonalOpenings } from '@/components/openings/personal-openings';
import { StyleSwitch } from '@/components/openings/style-switch';
import { getSavedAccounts } from '@/lib/auth';
import { parseQuery } from '@/lib/load-report';

// Свои партии обычно уже в кеше, но первая выгрузка может занять до минуты.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Дебюты — Chess Prep' };

export default async function OpeningsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const style = params.style === 'attack' || params.style === 'solid' ? params.style : null;
  let parsed = parseQuery(params);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  const query = parsed.kind === 'ok' ? { ...parsed.query } : {};
  const link = (path: string, extra: Record<string, string> = {}) => {
    const s = new URLSearchParams({ ...query, ...extra }).toString();
    return s ? `${path}?${s}` : path;
  };
  const toGuide = (path: string) => link(path);
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Дебюты</h1>
        <p className="max-w-2xl text-muted">
          Не заучивать ходы, а понимать: зачем каждый ход, какой план и когда дебют работает.
        </p>
      </header>
      <StyleSwitch style={style} href={(extra) => link('/openings', extra)} />
      {parsed.kind === 'ok' ? (
        <Suspense
          key={JSON.stringify(parsed.accounts)}
          fallback={<GuideGroups style={style} href={toGuide} marks={null} />}
        >
          <PersonalOpenings accounts={parsed.accounts} style={style} href={toGuide} />
        </Suspense>
      ) : (
        <GuideGroups style={style} href={toGuide} marks={null} />
      )}
    </main>
  );
}
