import Link from 'next/link';
import { Suspense } from 'react';
import { parseDrillParams, withMe } from '@/lib/drill';
import { parseQuery, type QueryParams } from '@/lib/load-report';
import { DrillContent } from './drill-content';

/** «Сыграть с соперником»: прогон дебюта или партия целиком против его двойника. */
export async function DrillPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const params = await searchParams;
  const parsed = parseQuery(params);
  const wanted = parseDrillParams(params);
  // ?self=1 — «Сыграть против себя»: бот на ваших собственных партиях.
  const self = params.self === '1' && parsed.kind === 'ok';
  const me = parseQuery(params, 'me_');
  const opponent =
    parsed.kind === 'ok' ? withMe(parsed.query, me.kind === 'ok' ? me.query : undefined) : {};
  const query = { ...opponent, ...(self && { self: '1' as const }) };
  const back = self
    ? {
        href: `/me/scout?${new URLSearchParams({ ...(parsed.kind === 'ok' ? parsed.query : {}) })}`,
        label: '← Глазами соперника',
      }
    : {
        href: parsed.kind === 'ok' ? `/vs?${new URLSearchParams({ ...opponent })}` : '/vs',
        label: '← Я против соперника',
      };
  return (
    <main className="mx-auto grid max-w-[1360px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <header className="grid gap-1">
        <Link href={back.href} className="w-fit text-sm text-felt hover:text-felt-dark">
          {back.label}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {self ? 'Сыграть против себя' : 'Сыграть с соперником'}
        </h1>
        <p className="text-muted">
          {self
            ? 'Так против вас сыграет соперник, который подготовился: ваш дебют, ваши ошибки.'
            : parsed.kind === 'ok'
              ? `Против ${parsed.accounts.map((a) => a.username).join(' + ')}: дебют — его настоящие ходы из партий`
              : 'Сыграйте против настоящих ходов соперника'}
        </p>
      </header>
      {parsed.kind === 'ok' ? (
        <Suspense
          key={JSON.stringify({ ...parsed.query, ...wanted })}
          fallback={<p className="text-sm text-muted">Собираем дебюты соперника…</p>}
        >
          <DrillContent accounts={parsed.accounts} query={query} wanted={wanted} />
        </Suspense>
      ) : (
        <p className="text-sm text-muted">
          {parsed.kind === 'invalid' ? `${parsed.message}. ` : ''}Укажите соперника в разделе{' '}
          <Link href="/vs" className="text-felt hover:text-felt-dark">
            «Я против соперника»
          </Link>{' '}
          или{' '}
          <Link href="/" className="text-felt hover:text-felt-dark">
            «Соперник»
          </Link>
          .
        </p>
      )}
    </main>
  );
}
