import { giftStats, type PlayerAccount } from '@chess-prep/engine';
import Link from 'next/link';
import { meHref } from '@/components/me/views';
import { TiltPanel } from '@/components/me/tilt-panel';
import { TimePanel } from '@/components/me/time-panel';
import { SteerPanel } from '@/components/opponent/steer-panel';
import { drillHref } from '@/lib/drill';
import { figurineText } from '@/lib/figurine';
import { accountsToQuery, loadReport } from '@/lib/load-report';
import { scoutFacts } from '@/lib/scout';

const PRIMARY =
  'inline-flex w-fit items-center rounded-lg bg-felt px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-felt-dark';
const SECONDARY =
  'inline-flex w-fit items-center rounded-lg border border-stone-200 bg-sheet px-4 py-2.5 text-sm font-medium hover:bg-stone-50';

/** Факты с действиями, «Сыграть против себя», куда поведут, время и тильт. */
export async function ScoutContent({ accounts }: { accounts: PlayerAccount[] }) {
  // Взгляд соперника: слабые линии — только те, куда партию может направить он.
  const data = await loadReport(accounts, 'opponent');
  const query = accountsToQuery(accounts);
  const facts = scoutFacts({ ...data, gifts: giftStats(data.games, accounts) }, query);
  const self = { ...query, self: '1' as const };
  const detail = (view: 'openings' | 'time' | 'tilt') => meHref({ query }, { view });
  if (data.report.totalGames === 0) {
    return (
      <div className="grid gap-3 text-sm">
        {data.errors.map((e) => (
          <p
            key={e.account.platform}
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-900"
          >
            {e.message}
          </p>
        ))}
        <p className="text-muted">
          Партий не найдено — смотреть не на что. Проверьте ник в{' '}
          <Link href={meHref({ query })} className="text-felt hover:text-felt-dark">
            «Моей игре»
          </Link>
          .
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-6">
      {facts.length > 0 ? (
        <ol className="grid gap-4 md:grid-cols-2">
          {facts.map((f, i) => (
            <li
              key={f.kind}
              className="grid content-start gap-2 rounded-xl border border-stone-200 bg-sheet p-5"
            >
              <p className="text-sm font-medium text-loss">
                {i + 1}. {f.title}
              </p>
              <p className="text-lg leading-snug font-semibold">{figurineText(f.text)}</p>
              <p className="text-sm leading-relaxed text-stone-700">{f.fix}</p>
              {f.action && (
                <Link
                  href={f.action.href}
                  className="mt-1 w-fit text-sm text-felt hover:text-felt-dark"
                >
                  {f.action.label} →
                </Link>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-stone-200 bg-sheet p-5 text-[15px]">
          Явных дыр соперник не найдёт: ни провальных дебютов, ни частой привычки, ни проблем со
          временем. Держите уровень и разбирайте свежие партии.
        </p>
      )}

      <section className="grid gap-3 rounded-xl border border-felt/30 bg-felt-soft p-5">
        <h2 className="text-lg font-semibold">Сыграть против себя</h2>
        <p className="max-w-3xl text-sm text-stone-700">
          Бот играет ваши дебюты вашими же ходами из партий, дальше — с вашей силой и вашей частотой
          ошибок. Так против вас сыграет соперник, который подготовился. Найдите, как наказать
          собственные привычки.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={drillHref(self, undefined, 'game')} className={PRIMARY}>
            Партия против себя
          </Link>
          <Link href={drillHref(self)} className={SECONDARY}>
            Прогнать свои дебюты
          </Link>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <SteerPanel report={data.report} moreHref={detail('openings')} perspective="self" />
        <div className="grid gap-6">
          <TimePanel
            time={data.time}
            mainTimeClass={data.mainTimeClass}
            moreHref={detail('time')}
          />
          <TiltPanel tilt={data.tilt} moreHref={detail('tilt')} />
        </div>
      </div>
    </div>
  );
}
