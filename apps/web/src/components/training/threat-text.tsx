import type { OpponentIdea, Threat, TrainingPosition } from '@chess-prep/engine';
import { figurine } from '@/lib/figurine';

/** «Проверка перед ходом» — ответ на свой ход; «Что хочет соперник?» — угроза до своего хода. */
export type StepMode = 'check' | 'idea';

export const TEXT: Record<
  StepMode,
  { question: string; hint: string; seen: string; missed: string; next: string; checklist: string }
> = {
  check: {
    question: 'Чем ответит соперник?',
    hint: 'Сделайте на доске ход за соперника — самый опасный.',
    seen: 'Верно, угрозу видно: ',
    missed: 'Соперник отвечает ',
    next: 'Найти ход лучше',
    checklist: 'Перед каждым ходом спросите себя:',
  },
  idea: {
    question: 'Что он угрожает?',
    hint: 'Сделайте на доске ход за соперника — как будто он ходит ещё раз.',
    seen: 'Верно, соперник угрожает ',
    missed: 'Соперник угрожает ',
    next: 'Найти защиту',
    checklist: 'После каждого хода соперника спросите: зачем он так сыграл?',
  },
};

/** Какой ход показан стрелкой: свой из партии или последний ход соперника. */
export function Intro({ p, threat }: { p: TrainingPosition; threat: Threat | OpponentIdea }) {
  if ('lastSan' in threat) {
    const last =
      p.color === 'white'
        ? `${p.moveNumber - 1}… ${threat.lastSan}`
        : `${p.moveNumber}. ${threat.lastSan}`;
    return <p className="text-muted">Соперник сыграл {figurine(last)} (стрелка на доске).</p>;
  }
  const dots = p.color === 'white' ? '.' : '…';
  return (
    <p className="text-muted">
      Вы сыграли {figurine(`${p.moveNumber}${dots} ${p.playedSan}`)} (стрелка на доске).
    </p>
  );
}
