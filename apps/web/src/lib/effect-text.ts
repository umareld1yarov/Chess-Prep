import type { Accuracy, EffectVerdict, GiftTrend, ThemeEffect } from '@chess-prep/engine';
import { percent, plural } from './format';

export const VERDICT_LABEL: Record<EffectVerdict, string> = {
  works: 'Работает',
  'games-better': 'В партиях реже',
  'training-only': 'В тренировке лучше',
  worse: 'В партиях чаще',
  unclear: 'Пока не ясно',
};

export const VERDICT_CLASS: Record<EffectVerdict, string> = {
  works: 'bg-green-50 text-win',
  'games-better': 'bg-green-50 text-win',
  'training-only': 'bg-amber-50 text-amber-800',
  worse: 'bg-red-50 text-loss',
  unclear: 'bg-stone-100 text-stone-600',
};

const rate = (x: number) => x.toFixed(1).replace('.', ',');
const share = (a: Accuracy) => percent(a.solved / a.total);
const attemptsLabel = (n: number) => `${n} ${plural(n, ['попытка', 'попытки', 'попыток'])}`;

/** «В тренировке: 40% → 75% (первые 8 и последние 8 попыток)» или почему вывода нет. */
export function trainingLine(
  e: Pick<ThemeEffect, 'earlier' | 'recent' | 'trainingTrend' | 'attempts'>,
): string {
  if (!e.earlier || !e.recent) {
    return e.attempts === 0
      ? 'В тренировке: позиций этой темы ещё не решали.'
      : `В тренировке: ${attemptsLabel(e.attempts)} — для сравнения нужно хотя бы 10.`;
  }
  const same = e.trainingTrend === 'same' ? ' — разница пока может быть случайной' : '';
  return (
    `В тренировке: ${share(e.earlier)} → ${share(e.recent)} решено ` +
    `(первые ${e.earlier.total} и последние ${e.recent.total} попыток)${same}.`
  );
}

/** «В партиях: 3,1 → 2,0 ошибки на 100 ходов (4 недели до → последние 7 дней)». */
export function gamesLine(e: ThemeEffect): string {
  const g = e.games;
  if (!g || g.earlier === null || g.recent === null) {
    return 'В партиях: пока мало разобранных партий, чтобы сравнить недели.';
  }
  const tail =
    g.trend === 'better'
      ? ' — стало заметно реже'
      : g.trend === 'worse'
        ? ' — стало чаще'
        : ' — разница пока может быть случайной';
  return (
    `В партиях: ${rate(g.earlier)} → ${rate(g.recent)} на 100 ваших ходов ` +
    `(4 недели до → последние 7 дней)${tail}.`
  );
}

/** «В партиях наказываете: 49% → 57% его ошибок (4 недели до → последние 7 дней)». */
export function giftGamesLine(t: GiftTrend): string {
  if (t.earlier.total === 0 || t.recent.total === 0) {
    return 'В партиях: пока мало разобранных партий, чтобы сравнить недели.';
  }
  const tail =
    t.trend === 'better'
      ? ' — стали наказывать чаще'
      : t.trend === 'worse'
        ? ' — стали упускать чаще'
        : t.trend === null
          ? ' — ошибок соперников пока мало для вывода'
          : ' — разница пока может быть случайной';
  return (
    `В партиях наказываете ошибки соперника: ${percent(t.earlier.punished / t.earlier.total)} → ` +
    `${percent(t.recent.punished / t.recent.total)} (4 недели до → последние 7 дней)${tail}.`
  );
}
