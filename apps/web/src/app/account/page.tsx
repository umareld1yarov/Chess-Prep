import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import { ProfileCard } from '@/components/profile/profile-card';
import type { SearchParams } from '@/components/report/report-page';
import { getCurrentUser, getSavedAccounts } from '@/lib/auth';
import { parseQuery } from '@/lib/load-report';
import { loadProfiles } from '@/lib/profiles';
import { logout } from '../login/actions';
import { AccountsForm } from './accounts-form';

export const metadata: Metadata = { title: 'Профиль — Chess Prep' };

/** Карточки площадок с рейтингами; загружаются отдельно, чтобы страница открывалась сразу. */
async function Profiles({ accounts }: { accounts: PlayerAccount[] }) {
  const results = await loadProfiles(accounts);
  return (
    <div className="grid gap-4">
      {results.map((r) =>
        'profile' in r ? (
          <ProfileCard key={r.account.platform} profile={r.profile} />
        ) : (
          <p
            key={r.account.platform}
            className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-loss"
          >
            {r.error}
          </p>
        ),
      )}
    </div>
  );
}

/**
 * Профиль игрока: его аккаунты на площадках с рейтингами и ники для отчётов.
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
    <main className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Профиль</h1>
        <p className="max-w-xl text-muted">
          Аккаунты на шахматных площадках и рейтинги — прямо с Lichess и Chess.com. По этим никам
          строятся «Моя игра» и ваша половина «Я против соперника».
        </p>
      </header>

      {accounts.length === 0 ? (
        <p className="text-sm text-muted">Укажите свои ники ниже — здесь появятся рейтинги.</p>
      ) : (
        <Suspense fallback={<p className="text-sm text-muted">Загружаю рейтинги с площадок…</p>}>
          <Profiles accounts={accounts} />
        </Suspense>
      )}

      {user ? (
        <>
          <section className="grid gap-3">
            <h2 className="text-lg font-semibold">Ники на площадках</h2>
            <AccountsForm accounts={accounts} />
          </section>
          <form action={logout} className="grid gap-1 text-sm text-muted">
            <span>Вы вошли как {user.email ?? 'пользователь без почты'}.</span>
            <button type="submit" className="justify-self-start underline underline-offset-2">
              Выйти
            </button>
          </form>
        </>
      ) : (
        <p className="text-sm text-muted">
          <Link href="/login" className="text-felt underline underline-offset-2">
            Войдите
          </Link>
          , чтобы сохранить ники: тогда профиль, «Моя игра» и тренировка откроются без ввода ника.
        </p>
      )}
    </main>
  );
}
