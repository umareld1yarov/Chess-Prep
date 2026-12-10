import Link from 'next/link';
import { myRepertoire, UNKNOWN_OPENING, type PlayerAccount } from '@chess-prep/engine';
import { percent, plural } from '@/lib/format';
import { loadReport } from '@/lib/load-report';
import { colorBaseline, isBehind, repertoireAdvice, SLOT_TITLE } from '@/lib/my-openings-advice';
import { openingNameRu } from '@/lib/opening-names';
import { OPENING_MIN_GAMES } from '@/lib/openings-merge';
import { cn } from '@/lib/utils';

/** Дебютов в столбце; остальные — одной строкой. */
const SHOWN = 6;

export type Href = (path: string, extra?: Record<string, string>) => string;

/** «Ваши дебюты»: совет одной фразой и что вы играете белыми и чёрными — по своим партиям. */
export async function MyRepertoire({ accounts, href }: { accounts: PlayerAccount[]; href: Href }) {
  const { games } = await loadReport(accounts, 'self');
  const slots = myRepertoire(games, accounts);
  if (slots.length === 0) return null;
  const advice = repertoireAdvice(slots);
  const page = (color: string, family: string) => href('/openings/my', { color, family });
  return (
    <section className="grid gap-4">
      <h2 className="text-lg font-semibold">Ваши дебюты</h2>
      {advice && (
        <div className="grid gap-3 rounded-xl border border-felt/40 bg-felt-soft p-4">
          <p className="text-[15px] leading-relaxed text-stone-800">{advice.text}</p>
          <Link
            href={page(advice.slot === 'white' ? 'white' : 'black', advice.opening.family)}
            className="w-fit rounded-lg bg-felt px-4 py-2 text-sm font-medium text-white hover:bg-felt-dark"
          >
            Открыть «{openingNameRu(advice.opening.family)}»
          </Link>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {slots.map((s) => {
          const base = colorBaseline(slots, s.color);
          const shown = s.openings
            .filter((o) => o.family !== UNKNOWN_OPENING && o.games >= 2)
            .slice(0, SHOWN);
          const rest = s.openings.length - shown.length;
          return (
            <div
              key={s.slot}
              className="grid content-start gap-2 rounded-xl border border-stone-200 bg-sheet p-4"
            >
              <h3 className="font-semibold">
                {SLOT_TITLE[s.slot]}{' '}
                <span className="text-sm font-normal text-muted">
                  · {s.games} {plural(s.games, ['партия', 'партии', 'партий'])} ·{' '}
                  {percent(s.points / s.games)}
                </span>
              </h3>
              <ul className="grid">
                {shown.map((o) => {
                  const behind = isBehind(o, base);
                  return (
                    <li key={o.family}>
                      <Link
                        href={page(s.color, o.family)}
                        className="-mx-2 flex items-baseline gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-stone-100"
                      >
                        <span className="min-w-0 flex-1 truncate">{openingNameRu(o.family)}</span>
                        <span className="shrink-0 text-muted tabular-nums">{o.games}</span>
                        <span
                          className={cn(
                            'w-10 shrink-0 text-right tabular-nums',
                            behind ? 'font-medium text-loss' : 'text-stone-700',
                          )}
                        >
                          {o.games >= OPENING_MIN_GAMES ? percent(o.points / o.games) : '—'}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {rest > 0 && (
                <p className="text-xs text-muted">
                  И ещё {rest} {plural(rest, ['дебют', 'дебюта', 'дебютов'])} по 1–2 партии.
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted">
        Все контроли вместе. Процент — от 5 партий, красным — на 5% и больше ниже вашего обычного
        результата этим цветом.
      </p>
    </section>
  );
}
