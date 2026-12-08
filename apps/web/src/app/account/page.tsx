import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser, getSavedAccounts } from '@/lib/auth';
import { logout } from '../login/actions';
import { AccountsForm } from './accounts-form';

export const metadata: Metadata = { title: 'Мои аккаунты — Chess Prep' };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const accounts = await getSavedAccounts();

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Мои аккаунты</h1>
        <p className="max-w-xl text-muted">
          Ваши ники на шахматных площадках. По ним строится «Моя игра» и ваша половина сравнения «Я
          против соперника».
        </p>
      </header>

      <AccountsForm accounts={accounts} />

      <form action={logout} className="grid gap-1 text-sm text-muted">
        <span>Вы вошли как {user.email ?? 'пользователь без почты'}.</span>
        <button type="submit" className="justify-self-start underline underline-offset-2">
          Выйти
        </button>
      </form>
    </main>
  );
}
