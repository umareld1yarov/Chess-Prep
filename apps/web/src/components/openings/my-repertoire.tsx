import { myRepertoire, openingHabits, type PlayerAccount } from '@chess-prep/engine';
import { figurine } from '@/lib/figurine';
import { percent, plural } from '@/lib/format';
import { loadReport } from '@/lib/load-report';
import { colorBaseline, repertoireAdvice, SLOT_TITLE } from '@/lib/my-openings-advice';
import { openingTiles, SLOT_SHORT } from '@/lib/opening-tiles';
import { HowCounted } from '@/components/me/how-counted';
import { HabitHero } from './habit-hero';
import { OpeningTiles } from './opening-tiles';
import { RepertoireRows } from './repertoire-rows';

/** Белыми подробно — только самый частый первый ход; остальные — одной строкой. */
const FIRST_MOVES = 1;

export type Href = (path: string, extra?: Record<string, string>) => string;

const games = (n: number) => `${n} ${plural(n, ['партия', 'партии', 'партий'])}`;

/**
 * «Ваши дебюты»: главная привычка на доске, плитки «где теряете очки» и свёрнутый
 * репертуар — таблицы нужны не первыми, а по клику.
 */
export async function MyRepertoire({ accounts, href }: { accounts: PlayerAccount[]; href: Href }) {
  const { games: all } = await loadReport(accounts, 'self');
  const slots = myRepertoire(all, accounts);
  if (slots.length === 0) return null;
  const advice = repertoireAdvice(slots);
  const habits = openingHabits(all, accounts);
  const tiles = openingTiles(slots);
  const page = (color: string) => (family: string) => href('/openings/my', { color, family });
  const open = (color: string, family: string) => page(color)(family);
  return (
    <section className="grid gap-4">
      <h2 className="text-lg font-semibold">Ваши дебюты</h2>
      <HabitHero
        items={habits.map((h) => ({ habit: h, href: open(h.color, h.family) }))}
        trainHref={href('/train', { habits: '1' })}
      />
      <OpeningTiles tiles={tiles} page={open} />
      {advice?.kind === 'scattered' && <p className="text-sm text-stone-700">{advice.text}</p>}
      <details className="group grid gap-3" open={habits.length === 0 && tiles.length === 0}>
        <summary className="w-fit cursor-pointer text-sm text-stone-700 select-none hover:text-ink">
          Весь репертуар:{' '}
          <span className="text-muted">
            {slots.map((s) => `${SLOT_SHORT[s.slot]} ${s.games}`).join(' · ')}
          </span>
        </summary>
        <div className="mt-3 grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
          {slots.map((s) => {
            const base = colorBaseline(slots, s.color);
            const others = s.firstMoves.slice(FIRST_MOVES, FIRST_MOVES + 2);
            const extra = s.firstMoves.slice(FIRST_MOVES + 2).reduce((n, f) => n + f.games, 0);
            return (
              <div
                key={s.slot}
                className="grid content-start gap-2 rounded-xl border border-stone-200 bg-sheet p-4"
              >
                <h3 className="font-semibold">
                  {SLOT_TITLE[s.slot]}{' '}
                  <span className="text-sm font-normal text-muted">
                    · {games(s.games)} · {percent(s.points / s.games)}
                  </span>
                </h3>
                {s.firstMoves.length === 0 ? (
                  <RepertoireRows
                    openings={s.openings}
                    baseline={base}
                    href={page(s.color)}
                    max={6}
                  />
                ) : (
                  <>
                    {s.firstMoves.slice(0, FIRST_MOVES).map((f) => (
                      <div
                        key={f.move}
                        className="grid gap-1 border-t border-stone-100 pt-2 first:border-0 first:pt-0"
                      >
                        <p className="text-sm font-medium">
                          Вы играете 1.{figurine(f.move)}{' '}
                          <span className="font-normal text-muted">
                            · {games(f.games)} · {percent(f.points / f.games)}
                          </span>
                        </p>
                        <RepertoireRows
                          openings={f.openings}
                          baseline={base}
                          href={page('white')}
                          max={5}
                        />
                      </div>
                    ))}
                    {others.length > 0 && (
                      <p className="border-t border-stone-100 pt-2 text-xs text-muted">
                        Другие первые ходы:{' '}
                        {others.map((f) => `1.${figurine(f.move)} — ${games(f.games)}`).join(', ')}
                        {extra > 0 && `, ещё ${games(extra)}`}.
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        <HowCounted>
          Все контроли вместе. Дебюты от 5 партий; красным — на 5% и больше ниже вашего обычного
          результата этим цветом. После 1.e4 дебют чаще выбирает соперник.
        </HowCounted>
      </details>
    </section>
  );
}
