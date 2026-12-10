import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { SearchParams } from '@/components/report/report-page';
import { GuidePage } from '@/components/openings/guide-page';
import { guideBySlug } from '@/content/openings';
import { getSavedAccounts } from '@/lib/auth';
import { parseQuery } from '@/lib/load-report';

// Свои партии обычно уже в кеше, но первая выгрузка может занять до минуты.
export const maxDuration = 60;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
  return { title: `${guide?.name ?? 'Дебют'} — Chess Prep` };
}

export default async function OpeningRoute({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  const query = await searchParams;
  let parsed = parseQuery(query);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  const q = parsed.kind === 'ok' ? new URLSearchParams({ ...parsed.query }).toString() : '';
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <GuidePage guide={guide} accounts={parsed.kind === 'ok' ? parsed.accounts : null} query={q} />
    </main>
  );
}
