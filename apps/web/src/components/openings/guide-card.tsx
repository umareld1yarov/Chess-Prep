import { Chess } from 'chess.js';
import Link from 'next/link';
import { StaticBoard } from '@/components/analysis/static-board';
import type { OpeningGuide } from '@/content/openings';
import { figurine } from '@/lib/figurine';
import { percent, plural } from '@/lib/format';
import type { GuideMark } from '@/lib/opening-recommend';
import { cn } from '@/lib/utils';

const LAST_MOVE = 'rgba(196, 148, 52, 0.85)';

/** Характерная позиция дебюта (после первых ходов списка) и её последний ход стрелкой. */
function preview(g: OpeningGuide) {
  const chess = new Chess();
  const moves = g.line.slice(0, g.preview ?? 7).map((m) => m.san);
  let last = null;
  for (const san of moves) last = chess.move(san);
  const text = moves
    .map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${figurine(san)}` : figurine(san)))
    .join(' ');
  return {
    fen: chess.fen(),
    arrows: last ? [{ startSquare: last.from, endSquare: last.to, color: LAST_MOVE }] : [],
    text,
  };
}

/** Карточка дебюта: доска с характерной позицией, название, одна строка, ходы и свои партии. */
export function GuideCard({
  guide: g,
  href,
  mark,
  highlight = false,
}: {
  guide: OpeningGuide;
  href: string;
  mark?: GuideMark | undefined;
  /** С этого дебюта советуем начать. */
  highlight?: boolean;
}) {
  const p = preview(g);
  return (
    <Link
      href={href}
      className={cn(
        'grid h-full grid-cols-[88px_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-4 rounded-xl border bg-sheet p-4 transition-colors hover:border-felt/50',
        highlight ? 'border-felt' : 'border-stone-200',
      )}
    >
      <StaticBoard
        id={`card-${g.slug}`}
        fen={p.fen}
        orientation={g.side}
        arrows={p.arrows}
        coordinates={false}
      />
      <span className="grid content-start gap-1.5">
        <span className="font-semibold">{g.name}</span>
        <span className="text-sm leading-snug text-stone-700">{g.tagline}</span>
        <span className="text-xs text-muted">{p.text}</span>
        {mark && (
          <span className="w-fit rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
            {mark.games} {plural(mark.games, ['ваша партия', 'ваши партии', 'ваших партий'])}
            {mark.score !== null && ` · ${percent(mark.score)}`}
          </span>
        )}
      </span>
    </Link>
  );
}
