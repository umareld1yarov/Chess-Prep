import type { GameRef } from '@chess-prep/engine';
import { formatDate } from '@/lib/format';

/** Ссылки на партии-доказательства. */
export function EvidenceLinks({ examples }: { examples: GameRef[] }) {
  if (examples.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap gap-x-2 text-xs">
      {examples.map((g) => (
        <a
          key={g.id}
          href={g.url}
          target="_blank"
          rel="noreferrer"
          className="text-stone-500 underline decoration-stone-300 underline-offset-2 hover:text-ink"
        >
          {formatDate(g.playedAt)}
        </a>
      ))}
    </span>
  );
}
