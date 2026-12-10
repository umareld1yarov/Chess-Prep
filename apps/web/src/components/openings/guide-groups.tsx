import { GUIDES, type OpeningGuide, type OpeningStyle } from '@/content/openings';
import type { GuideMark } from '@/lib/opening-recommend';
import { GuideCard } from './guide-card';

const GROUPS: { title: string; pick: (g: OpeningGuide) => boolean }[] = [
  { title: 'За белых', pick: (g) => g.side === 'white' },
  { title: 'За чёрных против 1.e4', pick: (g) => g.side === 'black' && g.against === 'e4' },
  { title: 'За чёрных против 1.d4', pick: (g) => g.side === 'black' && g.against === 'd4' },
];

/** Дебюты группами: за белых, против 1.e4, против 1.d4 — с пометками своих партий. */
export function GuideGroups({
  style,
  href,
  marks,
  highlight,
}: {
  style: OpeningStyle | null;
  href: (path: string) => string;
  marks: Map<string, GuideMark> | null;
  highlight?: string | undefined;
}) {
  const shown = GUIDES.filter((g) => !style || g.style === style);
  return (
    <>
      {GROUPS.map(({ title, pick }) => {
        const list = shown.filter(pick);
        if (list.length === 0) return null;
        return (
          <section key={title} className="grid gap-3">
            <h2 className="text-base font-semibold">{title}</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {list.map((g) => (
                <li key={g.slug}>
                  <GuideCard
                    guide={g}
                    href={href(`/openings/${g.slug}`)}
                    mark={marks?.get(g.slug)}
                    highlight={highlight === g.slug}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
