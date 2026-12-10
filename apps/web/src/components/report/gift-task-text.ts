import type { GiftTask } from '@chess-prep/engine';
import { gamesLabel, percent } from '@/lib/format';
import type { TaskText } from './plan-task-text';

/** Задача «Наказывайте ошибки соперника»: доля упущенных и тренировка темы. */
export function giftTaskText(t: GiftTask): TaskText {
  const missed = t.total - t.punished;
  return {
    title: 'Наказывайте ошибки соперника',
    stat: `упущено ${missed} из ${t.total} его ошибок`,
    why:
      `Из ${t.total} ошибок и зевков соперников вы упустили ${missed} (${percent(missed / t.total)}) — ` +
      `очки, которые они уже отдали (${gamesLabel(t.games)}).`,
    todo:
      'После каждого его хода спросите себя: что он оставил без защиты, что теперь можно ' +
      'забрать? Решите 10 позиций, где соперник только что ошибся.',
    focus: 'gift',
    linkLabel: 'Тренировать подарки',
  };
}
