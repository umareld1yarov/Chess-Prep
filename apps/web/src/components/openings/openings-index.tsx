import Link from 'next/link';
import { GUIDES, type OpeningGuide, type OpeningStyle } from '@/content/openings';
import { figurine } from '@/lib/figurine';
import { cn } from '@/lib/utils';
import { sideLabel, STYLE_LABEL, STYLE_TEXT } from './guide-labels';

const GROUPS: { title: string; pick: (g: OpeningGuide) => boolean }[] = [
  { title: 'За белых', pick: (g) => g.side === 'white' },
  { title: 'За чёрных против 1.e4', pick: (g) => g.side === 'black' && g.against === 'e4' },
  { title: 'За чёрных против 1.d4', pick: (g) => g.side === 'black' && g.against === 'd4' },
];

/** Первые ходы линии: «1. e4 e5 2. ♘f3 ♘c6 3. ♗c4». */
function firstMoves(g: OpeningGuide): string {
  const moves = g.line.slice(0, g.preview ?? 7).map((m) => m.san);
  return moves
    .map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${figurine(san)}` : figurine(san)))
    .join(' ');
}

/**
 * Дебюты: выбор стиля — «атаковать» или «надёжно», и по 2–4 дебюта за белых, против 1.e4
 * и против 1.d4. `query` — ники из адреса, чтобы в дебюте были видны свои партии.
 */
export function OpeningsIndex({ style, query }: { style: OpeningStyle | null; query: string }) {
  const href = (path: string, extra: Record<string, string> = {}) => {
    const params = new URLSearchParams(query);
    for (const [k, v] of Object.entries(extra)) params.set(k, v);
    const s = params.toString();
    return s ? `${path}?${s}` : path;
  };
  const shown = GUIDES.filter((g) => !style || g.style === style);
  return (
    <div className="grid gap-8">
      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Стиль игры">
        {(['attack', 'solid'] as const).map((s) => {
          const active = style === s;
          return (
            <Link
              key={s}
              href={active ? href('/openings') : href('/openings', { style: s })}
              aria-pressed={active}
              className={cn(
                'grid gap-1 rounded-xl border p-4 transition-colors',
                active
                  ? 'border-felt bg-felt-soft'
                  : 'border-stone-200 bg-sheet hover:border-felt/50',
              )}
            >
              <span className="font-semibold">{STYLE_LABEL[s]}</span>
              <span className="text-sm text-stone-700">{STYLE_TEXT[s]}</span>
            </Link>
          );
        })}
      </div>
      {GROUPS.map(({ title, pick }) => {
        const list = shown.filter(pick);
        if (list.length === 0) return null;
        return (
          <section key={title} className="grid gap-3">
            <h2 className="text-base font-semibold">{title}</h2>
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {list.map((g) => (
                <li key={g.slug}>
                  <Link
                    href={href(`/openings/${g.slug}`)}
                    className="grid h-full content-start gap-2 rounded-xl border border-stone-200 bg-sheet p-4 transition-colors hover:border-felt/50"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{g.name}</span>
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
                        {g.style === 'attack' ? 'Атака' : 'Надёжно'}
                      </span>
                    </span>
                    <span className="text-sm text-stone-700">{g.tagline}</span>
                    <span className="text-sm text-muted">{firstMoves(g)}</span>
                    <span className="sr-only">{sideLabel(g)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
