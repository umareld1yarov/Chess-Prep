import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import { ProfileSection } from '@/components/profile/profile-section';
import { ProfileSettings } from '@/components/profile/profile-settings';
import type { SearchParams } from '@/components/report/report-page';
import { getCurrentUser, getSavedAccounts } from '@/lib/auth';
import { parseQuery } from '@/lib/load-report';

export const metadata: Metadata = { title: 'Профиль — Chess Prep' };

/**
 * Профиль игрока: кто он, цель по рейтингу, рейтинги на площадках, внизу настройки.
 * Без входа — только просмотр по ?lichess=…&chesscom=….
 */
export default async function AccountPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  const parsed = parseQuery(await searchParams);
  let accounts: PlayerAccount[];
  if (user) accounts = await getSavedAccounts();
  else if (parsed.kind === 'ok') accounts = parsed.accounts;
  else redirect('/login');

  return (
    <main className="mx-auto grid w-full max-w-4xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-8 sm:py-10">
      {accounts.length === 0 ? (
        <header className="grid gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Профиль</h1>
          <p className="text-muted">
            Укажите свой ник на Chess.com или Lichess — здесь появятся ваши рейтинги и цель.
          </p>
        </header>
      ) : (
        <Suspense fallback={<p className="text-muted">Загружаю рейтинги с площадок…</p>}>
          <ProfileSection accounts={accounts} signedIn={user !== null} />
        </Suspense>
      )}

      {user ? (
        <ProfileSettings accounts={accounts} email={user.email} />
      ) : (
        <p className="text-sm text-muted">
          <Link href="/login" className="text-felt underline underline-offset-2">
            Войдите
          </Link>
          , чтобы поставить цель по рейтингу и сохранить ники: тогда профиль, «Моя игра» и
          тренировка откроются без ввода ника.
        </p>
      )}
    </main>
  );
}
