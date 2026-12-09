import type { MistakeSection } from '@chess-prep/engine';
import type { Perspective } from '@/lib/perspective';

const TEXT: Record<Perspective, (n: number, of: number) => string> = {
  self: (n, of) =>
    `В ${n} из ${of} ошибок и зевков угроза соперника была на доске ещё до вашего хода — вы её не заметили.`,
  opponent: (n, of) =>
    `В ${n} из ${of} его ошибок и зевков угроза была на доске ещё до его хода — он её не заметил.`,
};

/** Сколько ошибок — не заметил, что хочет соперник (угроза была до хода). */
export function IgnoredThreats({
  section: s,
  perspective,
}: {
  section: MistakeSection;
  perspective: Perspective;
}) {
  if (s.errors === 0 || s.ignoredThreats === 0) return null;
  return <p className="text-xs text-muted">{TEXT[perspective](s.ignoredThreats, s.errors)}</p>;
}
