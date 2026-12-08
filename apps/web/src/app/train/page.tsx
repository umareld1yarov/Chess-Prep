import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { PlayerAccount } from '@chess-prep/engine';
import { FocusTabs } from '@/components/training/focus-tabs';
import { TrainingSessionView } from '@/components/training/training-session';
import { getSavedAccounts } from '@/lib/auth';
import { ofGamesLabel } from '@/lib/format';
import { parseQuery } from '@/lib/load-report';
import { loadTraining } from '@/lib/load-training';
import { openingNameRu } from '@/lib/opening-names';
import { FOCUS_LABEL, parseFocus, parseOpening, type TrainingFocus } from '@/lib/training-focus';
import type { SearchParams } from '@/components/report/report-page';

export const maxDuration = 60;

export const metadata: Metadata = { title: 'Тренировка — Chess Prep' };

const LINK = 'text-ink underline underline-offset-2';

async function Training({
  accounts,
  focus,
  opening,
  baseQuery,
}: {
  accounts: PlayerAccount[];
  focus?: TrainingFocus;
  opening?: string;
  /** Ники из адреса — без темы и дебюта. */
  baseQuery: string;
}) {
  const { session, counts, totalGames, analyzedGames, signedIn, errors } = await loadTraining(
    accounts,
    focus,
    opening,
  );
  const tabsQuery = new URLSearchParams(baseQuery);
  if (opening) tabsQuery.set('opening', opening);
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
      {opening && (
        <p className="text-sm">
          Дебют: <b>{openingNameRu(opening)}</b> — только позиции из партий с ним.{' '}
          <Link href={`/train?${baseQuery}`} className={LINK}>
            Все дебюты
          </Link>
        </p>
      )}
      <FocusTabs current={focus} counts={counts} baseQuery={tabsQuery.toString()} />
      {stats}
      {session.items.length > 0 ? (
        <TrainingSessionView
          key={session.items.map((p) => p.id).join()}
          items={session.items}
          signedIn={signedIn}
        />
      ) : (
        <p className="text-sm">
          {session.total === 0 && focus
            ? `Позиций по теме «${FOCUS_LABEL[focus]}» пока нет — выберите другую тему.`
            : session.total === 0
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
  const params = await searchParams;
  const focus = parseFocus(params.focus);
  const opening = parseOpening(params.opening);
  const allParams = new URLSearchParams();
  for (const key of ['lichess', 'chesscom']) {
    const value = params[key];
    if (typeof value === 'string') allParams.set(key, value);
  }
  let parsed = parseQuery(params);
  if (parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: {} };
  }
  return (
    <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 sm:px-6">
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
          key={JSON.stringify([parsed.accounts, focus, opening])}
          fallback={<p className="text-sm text-muted">Собираем позиции из ваших ошибок…</p>}
        >
          <Training
            accounts={parsed.accounts}
            focus={focus}
            opening={opening}
            baseQuery={allParams.toString()}
          />
        </Suspense>
      )}
    </main>
  );
}
