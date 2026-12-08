import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Вход — Chess Prep' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  if (await getCurrentUser()) redirect('/account');
  const { error } = await searchParams;

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Вход</h1>
        <p className="max-w-xl text-muted">
          Без пароля: пришлём на почту ссылку для входа. Войдя, вы один раз укажете свои ники — и
          «Моя игра» будет открываться сразу.
        </p>
      </header>
      {error === 'link' && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 sm:max-w-sm">
          Ссылка устарела или уже использована. Запросите новую.
        </p>
      )}
      <LoginForm />
    </main>
  );
}
