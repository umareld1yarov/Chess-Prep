import {
  giftEffect,
  trainingEffects,
  type Attempt,
  type EffectVerdict,
  type GiftEffect,
  type GiftTrend,
  type ProgressSection,
  type ThemeEffect,
} from '@chess-prep/engine';
import type { TileTone } from './me-tiles';

/**
 * Темы «Тренировка работает?»: темы ошибок и «Подарки соперника» — когда в партиях есть
 * что сравнить или тему уже тренировали. Одно правило для списка и для плитки.
 */
export function effectEntries(
  attempts: readonly Attempt[],
  section: ProgressSection | undefined,
  gifts?: GiftTrend,
): { themes: ThemeEffect[]; gift: GiftEffect | null } {
  const gift = gifts ? giftEffect(attempts, gifts) : null;
  return {
    themes: trainingEffects(attempts, section),
    gift: gift && (gift.attempts > 0 || gift.games.trend !== null) ? gift : null,
  };
}

/**
 * Плитка «Тренировка работает?» одной цифрой: в скольких темах после тренировки ошибок
 * в партиях стало меньше. Нет доказанного — честно «пока не ясно» или что начать.
 */
export function effectSummary(
  attempts: readonly Attempt[],
  section: ProgressSection | undefined,
  gifts?: GiftTrend,
): { value: string | null; note: string; tone: TileTone } {
  const { themes, gift } = effectEntries(attempts, section, gifts);
  const all: { verdict: EffectVerdict; attempts: number }[] = gift ? [...themes, gift] : themes;
  const n = all.length;
  const count = (...v: EffectVerdict[]) => all.filter((e) => v.includes(e.verdict)).length;
  if (n === 0) {
    return {
      value: null,
      note: 'Решите позиции — здесь появится, стало ли ошибок меньше',
      tone: 'neutral',
    };
  }
  const works = count('works');
  if (works > 0) {
    return {
      value: `${works} из ${n}`,
      note: 'тем: после тренировки ошибок в партиях меньше',
      tone: 'good',
    };
  }
  const worse = count('worse');
  if (worse > 0) {
    return { value: `${worse} из ${n}`, note: 'тем: ошибок в партиях стало больше', tone: 'bad' };
  }
  const better = count('games-better', 'training-only');
  if (better > 0) {
    return {
      value: `${better} из ${n}`,
      note: 'тем идут лучше, но заслуга тренировки пока не видна',
      tone: 'neutral',
    };
  }
  if (all.every((e) => e.attempts === 0)) {
    return { value: null, note: 'Темы ещё не тренировали — решите их позиции', tone: 'neutral' };
  }
  return {
    value: null,
    note: 'Пока не ясно: нужно больше партий и решённых позиций',
    tone: 'neutral',
  };
}
