import type { ReactNode } from 'react';
import type { GamePhase, Mistake, MistakeKind } from '@chess-prep/engine';
import { formatDate } from '@/lib/format';
import { figurine, figurineText } from '@/lib/figurine';
import { motifSentence } from '@/lib/motif-text';

export const KIND_LABEL: Record<MistakeKind, string> = {
  blunder: 'зевок',
  mistake: 'ошибка',
  inaccuracy: 'неточность',
};

export const PHASE_LABEL: Record<GamePhase, string> = {
  opening: 'дебют',
  middlegame: 'миттельшпиль',
  endgame: 'эндшпиль',
};

/** Ссылка сразу на нужный ход: Lichess понимает #номер-полухода, Chess.com — нет. */
export function moveUrl(m: { url: string; ply: number }): string {
  return m.url.startsWith('https://lichess.org/') ? `${m.url}#${m.ply + 1}` : m.url;
}

/** Одна ошибка-доказательство: ход, цена, фаза, что было лучше, ссылка на партию. */
export function MistakeRow({ mistake: m, action }: { mistake: Mistake; action?: ReactNode }) {
  const move = `${m.moveNumber}${m.color === 'white' ? '.' : '…'} ${m.san}`;
  const what = motifSentence(m.motif, m.san);
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
      <span className="font-semibold">{figurine(move)}</span>
      <span className={m.kind === 'blunder' ? 'text-loss' : 'text-amber-700'}>
        {KIND_LABEL[m.kind]}
      </span>
      <span className="text-xs text-muted">{PHASE_LABEL[m.phase]}</span>
      {m.bestSan && (
        <span className="text-xs">
          лучше <span className="font-medium text-win">{figurine(m.bestSan)}</span>
        </span>
      )}
      <a
        href={moveUrl(m)}
        target="_blank"
        rel="noreferrer"
        className="text-xs text-stone-500 underline decoration-stone-300 underline-offset-2 hover:text-ink"
      >
        {formatDate(m.playedAt)}
      </a>
      {action}
      {what && <span className="basis-full text-xs text-stone-600">{figurineText(what)}</span>}
    </li>
  );
}
