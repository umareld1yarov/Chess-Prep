import type { GameRef } from '@chess-prep/engine';
import { formatDate } from '@/lib/format';

/** Ссылки на партии-доказательства: маленькие метки с датой партии. */
export function EvidenceLinks({ examples }: { examples: GameRef[] }) {
  if (examples.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted">Партии:</span>
      {examples.map((g) => (
        <a
          key={g.id}
          href={g.url}
          target="_blank"
          rel="noreferrer"
          className="rounded-md bg-stone-200/70 px-2 py-0.5 text-stone-700 hover:bg-felt-soft hover:text-felt"
        >
          {formatDate(g.playedAt)}
        </a>
      ))}
    </span>
  );
}
