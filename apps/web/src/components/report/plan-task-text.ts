import type { GamePhase, MotifGroup, MotifTask, PlanTask, TimeTask } from '@chess-prep/engine';
import {
  formatLine,
  gamesLabel,
  moveLabel,
  ofGamesLabel,
  percent,
  TIME_CLASS_LABEL,
} from '@/lib/format';
import type { TrainingFocus } from '@/lib/training-focus';
import { openingNameRu } from '@/lib/opening-names';
import { giftTaskText } from './gift-task-text';
import { troubleRatio } from './time-text';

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

const per100 = (errors: number, moves: number) => decimal((100 * errors) / Math.max(1, moves));

/** Привычка в ошибках: что не замечаете, как тренировать и что проверять за доской. */
const MOTIF_TASK: Record<
  MotifGroup,
  { title: string; what: string; check: string; tab: string; todo?: string; focus?: TrainingFocus }
> = {
  hanging: {
    title: 'Не оставлять фигуры без защиты',
    what: 'фигура без защиты: свою отдали или чужую не забрали',
    check: 'какие мои фигуры не защищены и что соперник может взять?',
    tab: 'проверка перед ходом',
    // Отданные фигуры — это непроверенный ответ соперника: тренируем саму проверку.
    todo: 'Пройдите 10 позиций «Проверка перед ходом»: найдите, чем соперник наказал ваш ход, и ход лучше.',
    focus: 'check',
  },
  tactics: {
    title: 'Видеть вилки и связки',
    what: 'вилки и связки: пропустили удар соперника или не нашли свой',
    check: 'может ли кто-то напасть сразу на две фигуры или связать фигуру с королём?',
    tab: 'вилки и связки',
  },
  mate: {
    title: 'Замечать мат',
    what: 'мат: после вашего хода соперник ставит мат или вы не поставили свой',
    check: 'какие шахи будут у соперника после моего хода и какие есть у меня?',
    tab: 'мат',
  },
};

/** Столько ошибок темы с угрозой, бывшей до хода, — и это половина темы: тренируем «что хочет соперник». */
const IDEA_MIN = 3;

function motifTaskText(t: MotifTask): TaskText {
  const m = MOTIF_TASK[t.group];
  const why =
    `${t.count} из ${t.errors} ваших ошибок и зевков — ${m.what} ` +
    `(${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}, ${gamesLabel(t.games)}).`;
  // Угрозу соперника не замечают ещё до своего хода — тренируем вопрос «зачем он так сыграл?».
  if (t.ignored >= IDEA_MIN && t.ignored * 2 >= t.count) {
    return {
      title: m.title,
      why: `${why} В ${t.ignored} из них угроза соперника была на доске ещё до вашего хода.`,
      todo:
        'Пройдите 10 позиций «Что хочет соперник?»: найдите его угрозу, потом защиту. ' +
        'После каждого хода соперника в партии спрашивайте: зачем он так сыграл?',
      focus: 'idea',
      linkLabel: 'Тренировать: что хочет соперник',
    };
  }
  return {
    title: m.title,
    why,
    todo: `${m.todo ?? 'Решите 15 позиций на эту тему из своих партий.'} Перед каждым ходом в партии спрашивайте: ${m.check}`,
    focus: m.focus ?? t.group,
    linkLabel: `Тренировать: ${m.tab}`,
  };
}

/** Задача про часы: проигрыши по времени, ошибки в цейтноте или долгий дебют. */
function timeTaskText(t: TimeTask): TaskText {
  const where = `${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}, ${gamesLabel(t.games)}`;
  const rule = 'Правило недели: к середине партии на часах — не меньше половины времени.';
  const train = { focus: 'time' as const, linkLabel: 'Тренировать: цейтнот' };
  switch (t.problem) {
    case 'flagging':
      return {
        title: 'Не проигрывать по времени',
        why: `${t.lostOnTime} из ${t.losses} поражений — по времени (${where}).`,
        todo: `${rule} Мало времени — играйте простые надёжные ходы, лучший не ищите.`,
        ...train,
      };
    case 'trouble-errors': {
      const e = t.errors;
      return {
        title: 'Меньше ошибок в цейтноте',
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
    case 'time':
      return timeTaskText(t);
    case 'motif':
      return motifTaskText(t);
    case 'gift':
      return giftTaskText(t);
    case 'daily':
      return {
        title: 'Каждый день — тренировка на сегодня',
        why:
          '12 позиций из своих ошибок, около 12 минут: повторы, главная привычка и свежие ' +
          'партии. Через неделю «Тренировка работает?» покажет, стала ли ошибка реже в партиях.',
        todo: 'Откройте «Тренировку на сегодня» и решите её целиком.',
        focus: 'all',
        linkLabel: 'Открыть тренировку',
      };
  }
}
