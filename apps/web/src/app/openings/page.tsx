import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import type { SearchParams } from '@/components/report/report-page';
import { GuideGroups } from '@/components/openings/guide-groups';
import { MyRepertoire } from '@/components/openings/my-repertoire';
import { PersonalOpenings } from '@/components/openings/personal-openings';
import { StyleSwitch } from '@/components/openings/style-switch';
import { resolveAccounts } from '@/lib/openings-accounts';

// Свои партии обычно уже в кеше, но первая выгрузка может занять до минуты.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Дебюты — Chess Prep' };

export default async function OpeningsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const style = params.style === 'attack' || params.style === 'solid' ? params.style : null;
  const { accounts, link } = await resolveAccounts(params);
  const toGuide = (path: string) => link(path);
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Дебюты</h1>
        <p className="max-w-2xl text-muted">
          Сначала — ваши дебюты: где в них уходят очки. Ниже — разборы, чтобы понять идеи, а не
          заучивать ходы.
        </p>
      </header>
      {accounts ? (
        <Suspense
          key={JSON.stringify(accounts)}
          fallback={<p className="text-sm text-muted">Смотрим ваши партии…</p>}
        >
          <MyRepertoire accounts={accounts} href={link} />
        </Suspense>
      ) : (
        <p className="rounded-xl border border-stone-200 bg-sheet p-4 text-sm text-stone-700">
          Укажите свой ник в{' '}
          <Link href="/me" className="font-medium text-felt underline underline-offset-2">
            «Моей игре»
          </Link>{' '}
          — здесь появятся ваши дебюты и где в них уходят очки.
        </p>
      )}
      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">Изучить новый дебют</h2>
        <StyleSwitch style={style} href={(extra) => link('/openings', extra)} />
        {accounts ? (
          <Suspense
            key={JSON.stringify(accounts)}
            fallback={<GuideGroups style={style} href={toGuide} marks={null} />}
          >
            <PersonalOpenings accounts={accounts} style={style} href={toGuide} />
          </Suspense>
        ) : (
          <GuideGroups style={style} href={toGuide} marks={null} />
        )}
      </section>
    </main>
  );
}
