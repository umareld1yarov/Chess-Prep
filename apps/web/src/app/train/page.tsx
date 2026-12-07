import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { PlayerAccount } from '@chess-prep/engine';
import { TrainingSessionView } from '@/components/training/training-session';
import { getSavedAccounts } from '@/lib/auth';
import { ofGamesLabel } from '@/lib/format';
import { parseQuery } from '@/lib/load-report';
import { loadTraining } from '@/lib/load-training';
import type { SearchParams } from '@/components/report/report-page';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Тренировка — Chess Prep' };

const LINK = 'text-ink underline underline-offset-2';

async function Training({ accounts }: { accounts: PlayerAccount[] }) {
  const { session, totalGames, analyzedGames, signedIn, errors } = await loadTraining(accounts);
  const stats = (
    <p className="text-sm text-muted">
      Позиций из ваших ошибок: {session.total}, выучено {session.learned}. Взяты из{' '}
      {ofGamesLabel(analyzedGames)}, разобранных Stockfish (всего партий {totalGames}).
    </p>
  );
  return (
    <div className="grid gap-6">
      {errors.map((e) => (
        <p key={e.account.platform} className="text-sm text-loss">
          {e.message}
        </p>
      ))}
      {stats}
      {session.items.length > 0 ? (
        <TrainingSessionView
          key={session.items.map((p) => p.id).join()}
          items={session.items}
          signedIn={signedIn}
        />
      ) : (
        <p className="text-sm">
          {session.total === 0
            ? 'Пока нечего тренировать: позиции появятся, когда партии будут разобраны движком.'
            : 'На сегодня всё повторено. Следующие позиции вернутся позже — загляните завтра.'}
        </p>
      )}
      {!signedIn && (
        <p className="text-sm text-muted">
          <Link href="/login" className={LINK}>
            Войдите
          </Link>
          , чтобы прогресс сохранялся и позиции возвращались на повторение.
        </p>
      )}
    </div>
  );
}

export default async function TrainPage({ searchParams }: { searchParams: SearchParams }) {
  let parsed = parseQuery(await searchParams);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Тренировка</h1>
        <p className="max-w-2xl text-muted">
          Позиции из ваших собственных партий, где вы ошиблись. Найдите ход, который упустили.
          Решённые позиции возвращаются всё реже, нерешённые — скоро.
        </p>
      </header>
      {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
      {parsed.kind === 'empty' && (
        <p className="text-sm">
          <Link href="/account" className={LINK}>
            Сохраните свои ники
          </Link>{' '}
          или откройте тренировку из раздела{' '}
          <Link href="/me" className={LINK}>
            «Моя игра»
          </Link>
          .
        </p>
      )}
      {parsed.kind === 'ok' && (
        <Suspense
          key={JSON.stringify(parsed.accounts)}
          fallback={<p className="text-sm text-muted">Собираем позиции из ваших ошибок…</p>}
        >
          <Training accounts={parsed.accounts} />
        </Suspense>
      )}
    </main>
  );
}
