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

/**
 * «Тренировка: 40% → 75% решено» или почему вывода нет. Коротко: вывод — на плашке рядом
 * (VERDICT_LABEL), что с чем сравнивали — в «Как считали» (EFFECT_HOW).
 */
export function trainingLine(
  e: Pick<ThemeEffect, 'earlier' | 'recent' | 'trainingTrend' | 'attempts'>,
): string {
  if (!e.earlier || !e.recent) {
    return e.attempts === 0
      ? 'Тренировка: ещё не решали'
      : `Тренировка: ${attemptsLabel(e.attempts)} из 10 нужных`;
  }
  return `Тренировка: ${share(e.earlier)} → ${share(e.recent)} решено`;
}

const TREND_TAIL = { better: ' — реже', worse: ' — чаще', same: '' } as const;

/** «Партии: 3,1 → 2,0 на 100 ходов — реже». */
export function gamesLine(e: ThemeEffect): string {
  const g = e.games;
  if (!g || g.earlier === null || g.recent === null) {
    return 'Партии: мало разобранных, чтобы сравнить недели';
  }
  return `Партии: ${rate(g.earlier)} → ${rate(g.recent)} на 100 ходов${g.trend ? TREND_TAIL[g.trend] : ''}`;
}

/** «Партии: наказали 49% → 57% его ошибок». */
export function giftGamesLine(t: GiftTrend): string {
  if (t.earlier.total === 0 || t.recent.total === 0) {
    return 'Партии: мало разобранных, чтобы сравнить недели';
  }
  const tail =
    t.trend === 'better'
      ? ' — чаще'
      : t.trend === 'worse'
        ? ' — реже'
        : t.trend === null
          ? ' — пока мало для вывода'
          : '';
  return (
    `Партии: наказали ${percent(t.earlier.punished / t.earlier.total)} → ` +
    `${percent(t.recent.punished / t.recent.total)} его ошибок${tail}`
  );
}

/** Что с чем сравнивали — для «Как считали». */
export const EFFECT_HOW =
  'Тренировка — первая половина попыток по теме против второй. Партии — 4 недели до против ' +
  'последних 7 дней. «Работает» — только если в партиях ошибка стала реже и это не похоже на ' +
  'случайность: точность в тренировке растёт и оттого, что позиции повторяются.';
