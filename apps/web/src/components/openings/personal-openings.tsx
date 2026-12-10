import Link from 'next/link';
import type { PlayerAccount } from '@chess-prep/engine';
import type { OpeningStyle } from '@/content/openings';
import { percent, plural } from '@/lib/format';
import { loadReport } from '@/lib/load-report';
import { guideMarks, openingAdvice } from '@/lib/opening-recommend';
import { GuideGroups } from './guide-groups';

/** «С чего начать» по своим партиям и дебюты с пометками, сколько вы их играли. */
export async function PersonalOpenings({
  accounts,
  style,
  href,
}: {
  accounts: PlayerAccount[];
  style: OpeningStyle | null;
  href: (path: string) => string;
}) {
  const { report } = await loadReport(accounts, 'self');
  const advice = openingAdvice(report);
  const color = advice?.guide.side === 'white' ? 'Белыми' : 'Чёрными';
  return (
    <>
      {advice && (
        <section className="grid gap-2 rounded-xl border border-felt/40 bg-felt-soft p-4">
          <h2 className="text-base font-semibold">С чего начать</h2>
          <p className="text-[15px] leading-relaxed text-stone-700">
            {color} вы играете дебют «{advice.guide.name}»: {advice.stats.games}{' '}
            {plural(advice.stats.games, ['партия', 'партии', 'партий'])}, набрано{' '}
            {percent(advice.stats.score)}
            {advice.behind && advice.stats.baseline !== null
              ? ` — а обычно этим цветом ${percent(advice.stats.baseline)}. Разберите его идеи: здесь вы теряете больше всего.`
              : '. Это ваш самый частый дебют из раздела — начните с его идей.'}
          </p>
          <Link
            href={href(`/openings/${advice.guide.slug}`)}
            className="w-fit rounded-lg bg-felt px-4 py-2 text-sm font-medium text-white hover:bg-felt-dark"
          >
            Открыть «{advice.guide.name}»
          </Link>
        </section>
      )}
      <GuideGroups
        style={style}
        href={href}
        marks={guideMarks(report)}
        highlight={advice?.guide.slug}
      />
    </>
  );
}
