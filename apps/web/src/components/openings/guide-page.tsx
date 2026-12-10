import Link from 'next/link';
import { Suspense } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import { Panel } from '@/components/me/panel';
import type { OpeningGuide } from '@/content/openings';
import { DEFAULT_RATING } from '@/lib/drill';
import { figurineText } from '@/lib/figurine';
import { GuideBot } from './guide-bot';
import { MOMENT_LABEL, sideLabel, STYLE_LABEL } from './guide-labels';
import { LineViewer } from './line-viewer';
import { MyGamesInOpening } from './my-games-in-opening';

const CHIP = 'rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700';

/** Список пунктов: «когда работает», «главные идеи». */
function Points({ items }: { items: readonly string[] }) {
  return (
    <ul className="grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-stone-700 marker:text-muted">
      {items.map((t) => (
        <li key={t}>{figurineText(t)}</li>
      ))}
    </ul>
  );
}

/**
 * Дебют целиком: цель, основная линия с объяснением ходов, главные идеи, когда работает
 * и когда нет, важные моменты, ваши партии в нём и партия против бота с конца линии.
 */
export function GuidePage({
  guide: g,
  accounts,
  query,
}: {
  guide: OpeningGuide;
  accounts: PlayerAccount[] | null;
  query: string;
}) {
  const moves = g.line.map((m) => m.san);
  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <Link
          href={`/openings${query ? `?${query}` : ''}`}
          className="w-fit text-sm text-felt hover:text-felt-dark"
        >
          ← Дебюты
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{g.name}</h1>
        <div className="flex flex-wrap gap-2">
          <span className={CHIP}>{sideLabel(g)}</span>
          <span className={CHIP}>{STYLE_LABEL[g.style]}</span>
        </div>
        <p className="max-w-3xl text-[15px] leading-relaxed text-stone-700">
          {figurineText(g.goal)}
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)] xl:items-start">
        <Panel icon="book" title="Основная линия">
          <LineViewer
            id={`${g.slug}-line`}
            moves={moves}
            comments={g.line.map((m) => m.why)}
            orientation={g.side}
            empty="Нажимайте → или стрелку на клавиатуре: у важных ходов (подчёркнуты) — зачем он сделан."
          />
        </Panel>
        <div className="grid gap-6">
          <Panel icon="bulb" iconClass="text-brass" title="Главные идеи">
            <Points items={g.ideas} />
          </Panel>
          <div className="grid gap-6 md:grid-cols-2">
            <Panel icon="trend" iconClass="text-win" title="Когда работает">
              <Points items={g.works} />
            </Panel>
            <Panel icon="alert" iconClass="text-loss" title="Когда перестаёт работать">
              <Points items={g.fails} />
            </Panel>
          </div>
        </div>
      </div>

      {g.moments.length > 0 && (
        <section className="grid gap-3" aria-labelledby="moments">
          <h2 id="moments" className="text-base font-semibold">
            Важные моменты
          </h2>
          <ul className="grid gap-4 lg:grid-cols-2">
            {g.moments.map((m, i) => (
              <li
                key={m.title}
                className="grid content-start gap-3 rounded-xl border border-stone-200 bg-sheet p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className={CHIP}>{MOMENT_LABEL[m.kind]}</span>
                  <span className="font-semibold">{m.title}</span>
                </div>
                <p className="text-[15px] leading-relaxed text-stone-700">{figurineText(m.text)}</p>
                <LineViewer
                  id={`${g.slug}-moment-${i}`}
                  moves={m.moves}
                  orientation={g.side}
                  initialPly={m.moves.length}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <Panel icon="user" title="Ваши партии и практика">
        {accounts ? (
          <Suspense fallback={<p className="text-sm text-muted">Смотрим ваши партии…</p>}>
            <MyGamesInOpening guide={g} accounts={accounts} query={query} />
          </Suspense>
        ) : (
          <div className="grid gap-3">
            <p className="text-sm text-stone-700">
              Войдите или укажите ники в «Моей игре» — здесь будет видно, как этот дебют идёт в
              ваших партиях.
            </p>
            <GuideBot moves={moves} side={g.side} rating={DEFAULT_RATING} />
          </div>
        )}
      </Panel>
    </div>
  );
}
