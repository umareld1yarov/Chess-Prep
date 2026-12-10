import type { GamePhase, PlanTask, TimeTask } from '@chess-prep/engine';
import {
  formatLine,
  gamesLabel,
  moveLabel,
  ofGamesLabel,
  percent,
  plural,
  TIME_CLASS_LABEL,
} from '@/lib/format';
import type { TrainingFocus } from '@/lib/training-focus';
import { openingNameRu } from '@/lib/opening-names';
import { giftTaskText } from './gift-task-text';
import { motifTaskText } from './motif-task-text';
import { troubleRatio } from './time-text';

/** Текст задачи плана: что делаем, почему (с цифрами) и куда идти. */
export interface TaskText {
  title: string;
  /** Одна цифра вместо фразы: «4 из 18 поражений по времени». */
  stat: string;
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

const per100 = (errors: number, moves: number) => decimal((100 * errors) / Math.max(1, moves));

/** Задача про часы: проигрыши по времени, ошибки в цейтноте или долгий дебют. */
function timeTaskText(t: TimeTask): TaskText {
  const where = `${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}, ${gamesLabel(t.games)}`;
  const rule = 'Правило недели: к середине партии на часах — не меньше половины времени.';
  const train = { focus: 'time' as const, linkLabel: 'Тренировать: цейтнот' };
  switch (t.problem) {
    case 'flagging':
      return {
        title: 'Не проигрывать по времени',
        stat: `${t.lostOnTime} из ${t.losses} поражений — по времени`,
        why: `${t.lostOnTime} из ${t.losses} поражений — по времени (${where}).`,
        todo: `${rule} Мало времени — играйте простые надёжные ходы, лучший не ищите.`,
        ...train,
      };
    case 'trouble-errors': {
      const e = t.errors;
      return {
        title: 'Меньше ошибок в цейтноте',
        stat: e
          ? `в цейтноте ошибок ${troubleRatio(e)} больше`
          : `цейтнот в ${t.troubleGames} из ${ofGamesLabel(t.games)}`,
        why: e
          ? `В цейтноте вы ошибаетесь ${troubleRatio(e)} чаще (ошибок и зевков на 100 ходов: ` +
            `${per100(e.troubleErrors, e.troubleMoves)} против ${per100(e.calmErrors, e.calmMoves)}). ` +
            `Цейтнот был в ${t.troubleGames} из ${ofGamesLabel(t.games)} ` +
            `(${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}).`
          : `Цейтнот был в ${t.troubleGames} из ${ofGamesLabel(t.games)} (${where}).`,
        todo: `${rule} И решите позиции из своих ошибок в цейтноте.`,
        ...train,
      };
    }
    case 'slow-opening':
      return {
        title: 'Быстрее в дебюте',
        stat: `${percent(t.opening?.you ?? 0)} времени на 10 ходов, у соперников ${percent(t.opening?.opponents ?? 0)}`,
        why:
          `На первые 10 ходов уходит ${percent(t.opening?.you ?? 0)} времени, у соперников — ` +
          `${percent(t.opening?.opponents ?? 0)} (${where}).`,
        todo:
          'Повторите первые 8–10 ходов своих основных дебютов, чтобы играть их не думая. ' +
          'Сэкономленное время пригодится в миттельшпиле.',
      };
  }
}

export function taskText(t: PlanTask): TaskText {
  switch (t.kind) {
    case 'phase':
      return {
        title: `${PHASE_TITLE[t.phase]}: меньше ошибок`,
        stat: `ошибок в ${decimal(t.ratio)} раза больше обычного`,
        why:
          `В ${PHASE_IN[t.phase]} вы ошибаетесь в ${decimal(t.ratio)} раза чаще, чем в среднем: ` +
          `ошибок и зевков — ${t.errors} на ${t.moves} ${plural(t.moves, ['ход', 'хода', 'ходов'])} ` +
          `(${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}, ${gamesLabel(t.games)}).`,
        todo: `Решите 15 позиций из ${PHASE_OF[t.phase]} своих партий.`,
        focus: t.phase,
        linkLabel: `Тренировать: ${PHASE_TITLE[t.phase].toLowerCase()}`,
      };
    case 'blunders':
      return {
        title: 'Меньше зевков',
        stat: `${decimal(t.perGame)} зевка за партию`,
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
        stat: `${percent(t.score)} очков, обычно ${percent(t.baseline)}`,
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
        stat: `после поражения ${percent(t.afterLoss)} очков, обычно ${percent(t.baseline)}`,
        why:
          `После поражения вы набираете ${percent(t.afterLoss)} вместо обычных ` +
          `${percent(t.baseline)} (${gamesLabel(t.games)} после поражения).`,
        todo:
          'Правило недели: проиграли — перерыв 10–15 минут. Два поражения подряд — ' +
          'конец игровой сессии.',
      };
    case 'time':
      return timeTaskText(t);
    case 'motif':
      return motifTaskText(t);
    case 'gift':
      return giftTaskText(t);
    case 'daily':
      return {
        title: 'Каждый день — тренировка на сегодня',
        stat: '12 позиций · около 12 минут',
        why:
          '12 позиций из своих ошибок, около 12 минут: повторы, главная привычка и свежие ' +
          'партии. Через неделю «Тренировка работает?» покажет, стала ли ошибка реже в партиях.',
        todo: 'Откройте «Тренировку на сегодня» и решите её целиком.',
        focus: 'all',
        linkLabel: 'Открыть тренировку',
      };
  }
}
