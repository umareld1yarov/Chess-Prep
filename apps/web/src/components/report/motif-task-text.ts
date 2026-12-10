import type { MotifGroup, MotifTask } from '@chess-prep/engine';
import { gamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import type { TrainingFocus } from '@/lib/training-focus';
import type { TaskText } from './plan-task-text';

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

/** Задача по главной привычке: тема ошибок, цифры и тренировка («что хочет соперник», если угрозу не видели). */
export function motifTaskText(t: MotifTask): TaskText {
  const m = MOTIF_TASK[t.group];
  const stat = `${t.count} из ${t.errors} ваших ошибок`;
  const why =
    `${t.count} из ${t.errors} ваших ошибок и зевков — ${m.what} ` +
    `(${TIME_CLASS_LABEL[t.timeClass].toLowerCase()}, ${gamesLabel(t.games)}).`;
  // Угрозу соперника не замечают ещё до своего хода — тренируем вопрос «зачем он так сыграл?».
  if (t.ignored >= IDEA_MIN && t.ignored * 2 >= t.count) {
    return {
      title: m.title,
      stat,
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
    stat,
    why,
    todo: `${m.todo ?? 'Решите 15 позиций на эту тему из своих партий.'} Перед каждым ходом в партии спрашивайте: ${m.check}`,
    focus: m.focus ?? t.group,
    linkLabel: `Тренировать: ${m.tab}`,
  };
}
