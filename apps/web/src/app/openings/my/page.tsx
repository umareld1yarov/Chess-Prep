import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MyOpeningContent } from '@/components/my-opening/my-opening-content';
import type { SearchParams } from '@/components/report/report-page';
import { openingNameRu } from '@/lib/opening-names';
import { resolveAccounts } from '@/lib/openings-accounts';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Ваш дебют — Chess Prep' };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Свой дебют по своим партиям: обычная линия, где ошибаетесь, партии и практика. */
export default async function MyOpeningPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const color = one(params.color) === 'black' ? 'black' : 'white';
  const family = one(params.family)?.slice(0, 100) ?? '';
  const { accounts, link, query } = await resolveAccounts(params);
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <Link href={link('/openings')} className="w-fit text-sm text-muted hover:text-ink">
          ← Дебюты
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {family ? openingNameRu(family) : 'Дебют не выбран'}
        </h1>
        <p className="text-muted">
          {color === 'white' ? 'Белыми' : 'Чёрными'} — по вашим партиям, все контроли вместе.
        </p>
      </header>
      {!accounts || !family ? (
        <p className="text-sm text-stone-700">
          Откройте дебют из списка «Ваши дебюты» на странице{' '}
          <Link href="/openings" className="font-medium text-felt underline underline-offset-2">
            «Дебюты»
          </Link>
          .
        </p>
      ) : (
        <Suspense fallback={<p className="text-sm text-muted">Смотрим ваши партии…</p>}>
          <MyOpeningContent
            accounts={accounts}
            family={family}
            color={color}
            query={new URLSearchParams(query).toString()}
          />
        </Suspense>
      )}
    </main>
  );
}
