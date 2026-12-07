import type { GamePhase, PlanTask } from '@chess-prep/engine';
import { formatLine, gamesLabel, moveLabel, percent, TIME_CLASS_LABEL } from '@/lib/format';
import type { TrainingFocus } from '@/lib/training-focus';
import { openingNameRu } from '@/lib/opening-names';

/** Текст задачи плана: что делаем, почему (с цифрами) и куда идти. */
export interface TaskText {
  title: string;
  why: string;
  todo: string;
  /** Тренировка с фокусом; undefined — задача не про позиции. */
  focus?: TrainingFocus | 'all';
  linkLabel?: string;
}

const PHASE_TITLE: Record<GamePhase, string> = {
  opening: 'Дебют',
  middlegame: 'Миттельшпиль',
  endgame: 'Эндшпиль',
};
const PHASE_IN: Record<GamePhase, string> = {
  opening: 'дебюте',
  middlegame: 'миттельшпиле',
  endgame: 'эндшпиле',
};
const PHASE_OF: Record<GamePhase, string> = {
  opening: 'дебюта',
  middlegame: 'миттельшпиля',
  endgame: 'эндшпиля',
};
const COLOR_BY = { white: 'белыми', black: 'чёрными' } as const;

const decimal = (x: number) => x.toFixed(1).replace('.', ',');

export function taskText(t: PlanTask): TaskText {
  switch (t.kind) {
    case 'phase':
      return {
        title: `${PHASE_TITLE[t.phase]}: меньше ошибок`,
        why:
          `В ${PHASE_IN[t.phase]} вы ошибаетесь в ${decimal(t.ratio)} раза чаще, чем в среднем: ` +
          `${t.errors} ошибок и зевков на ${t.moves} ходов ` +
          `(${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}, ${gamesLabel(t.games)}).`,
        todo: `Решите 15 позиций из ${PHASE_OF[t.phase]} своих партий.`,
        focus: t.phase,
        linkLabel: `Тренировать: ${PHASE_TITLE[t.phase].toLowerCase()}`,
      };
    case 'blunders':
      return {
        title: 'Меньше зевков',
        why:
          `В среднем ${decimal(t.perGame)} зевка за партию ` +
          `(${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}, ${gamesLabel(t.games)}).`,
        todo:
          'Решите 20 позиций из своих зевков. В партиях перед каждым ходом спрашивайте себя: ' +
          'что атакует соперник и что у меня осталось без защиты?',
        focus: 'blunders',
        linkLabel: 'Тренировать зевки',
      };
    case 'opening': {
      const line = t.moves.length > 0 ? formatLine(t.moves) : null;
      const last = t.moves.at(-1);
      return {
        title: t.name
          ? `«${openingNameRu(t.name)}» ${COLOR_BY[t.color]}`
          : `Дебют ${COLOR_BY[t.color]}: ${line ?? 'без названия'}`,
        why:
          `${gamesLabel(t.games)}, вы набираете ${percent(t.score)} при обычных ` +
          `${percent(t.baseline)} (${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}).`,
        todo:
          t.byPlayer && last && line
            ? `После вашего хода ${moveLabel(t.moves.length, last)} (${line}) очков меньше всего — ` +
              'откройте партии ниже и подготовьте другой ход.'
            : 'Откройте партии ниже и найдите, где теряется позиция: в самом дебюте или позже.',
      };
    }
    case 'tilt':
      return {
        title: 'Тильт после поражений',
        why:
          `После поражения вы набираете ${percent(t.afterLoss)} вместо обычных ` +
          `${percent(t.baseline)} (${gamesLabel(t.games)} после поражения).`,
        todo:
          'Правило недели: проиграли — перерыв 10–15 минут. Два поражения подряд — ' +
          'конец игровой сессии.',
      };
    case 'daily':
      return {
        title: 'Каждый день — 10 позиций',
        why: 'Повторение позиций из своих ошибок: так одна и та же ошибка не возвращается в партии.',
        todo: 'Откройте тренировку и решите позиции, которые пора повторить.',
        focus: 'all',
        linkLabel: 'Открыть тренировку',
      };
  }
}
