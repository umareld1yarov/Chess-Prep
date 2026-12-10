import { MOTIF_GROUPS, type MotifGroup } from '../mistakes/motif-group';
import type { GiftTrend } from '../gifts/gifts';
import type { ProgressMetric, ProgressSection, Trend } from '../progress/progress';
import { proportionZ, Z_SIGNIFICANT } from '../progress/stats';
import type { Attempt } from './streak';

/** Попыток по теме в каждой половине, чтобы сравнивать точность. */
export const EFFECT_MIN_HALF = 5;
/** «Тему тренировали» — хотя бы столько попыток: одна-две позиции заслугой тренировки не считаем. */
export const EFFECT_MIN_TRAINED = 5;
/** Меньше 10 процентных пунктов — не повод для вывода, даже если не случайно. */
const MIN_ACCURACY_CHANGE = 0.1;

/** Точность в тренировке: решено из попыток. */
export interface Accuracy {
  solved: number;
  total: number;
}

/**
 * Итог по теме:
 * - `works` — тему тренировали (от `EFFECT_MIN_TRAINED` попыток), и в партиях эта ошибка стала заметно реже;
 * - `games-better` — в партиях реже, но тему ещё не тренировали (заслуга не тренировки);
 * - `training-only` — в тренировке решаете лучше, в партиях пока не ясно;
 * - `worse` — в партиях стало чаще;
 * - `unclear` — данных мало или разница может быть случайной.
 */
export type EffectVerdict = 'works' | 'games-better' | 'training-only' | 'worse' | 'unclear';

export interface ThemeEffect {
  theme: MotifGroup;
  /** Первая и вторая половина попыток по теме (по времени); null — попыток мало. */
  earlier: Accuracy | null;
  recent: Accuracy | null;
  trainingTrend: Trend | null;
  /** Частота ошибки этой темы в партиях на 100 ходов: 4 недели до → последние 7 дней. */
  games: ProgressMetric | null;
  /** Всего попыток по теме. */
  attempts: number;
  verdict: EffectVerdict;
}

function accuracyTrend(a: Accuracy, b: Accuracy): Trend {
  const z = proportionZ(a.solved, a.total, b.solved, b.total);
  const delta = b.solved / b.total - a.solved / a.total;
  if (Math.abs(z) < Z_SIGNIFICANT || Math.abs(delta) < MIN_ACCURACY_CHANGE) return 'same';
  return delta > 0 ? 'better' : 'worse';
}

const count = (list: readonly Attempt[]): Accuracy => ({
  solved: list.filter((a) => a.correct).length,
  total: list.length,
});

/**
 * Работает ли тренировка по теме: точность в тренировке было → стало и частота той же
 * ошибки в партиях было → стало. «Лучше»/«хуже» — только при неслучайной разнице.
 * `attempts` — в порядке решения (старые первыми); `section` — прогресс основного контроля.
 */
export function themeEffect(
  theme: MotifGroup,
  attempts: readonly Attempt[],
  section: ProgressSection | undefined,
): ThemeEffect {
  const mine = attempts.filter((a) => a.themes.includes(theme));
  const half = Math.floor(mine.length / 2);
  const enough = half >= EFFECT_MIN_HALF;
  const earlier = enough ? count(mine.slice(0, half)) : null;
  const recent = enough ? count(mine.slice(mine.length - half)) : null;
  const trainingTrend = earlier && recent ? accuracyTrend(earlier, recent) : null;
  const games = section?.metrics.find((m) => m.key === theme) ?? null;

  let verdict: EffectVerdict = 'unclear';
  if (games?.trend === 'better')
    verdict = mine.length >= EFFECT_MIN_TRAINED ? 'works' : 'games-better';
  else if (games?.trend === 'worse') verdict = 'worse';
  else if (trainingTrend === 'better') verdict = 'training-only';
  return { theme, earlier, recent, trainingTrend, games, attempts: mine.length, verdict };
}

/** Эффект по всем темам ошибок, где есть хоть что-то показать: попытки или данные из партий. */
export function trainingEffects(
  attempts: readonly Attempt[],
  section: ProgressSection | undefined,
): ThemeEffect[] {
  return MOTIF_GROUPS.map((t) => themeEffect(t, attempts, section)).filter(
    (e) => e.attempts > 0 || (e.games?.earlier !== null && e.games?.earlier !== undefined),
  );
}

/** «Подарки соперника»: точность в тренировке темы и доля наказанных его ошибок в партиях. */
export interface GiftEffect {
  earlier: Accuracy | null;
  recent: Accuracy | null;
  trainingTrend: Trend | null;
  /** В партиях: доля наказанных ошибок соперника, 4 недели до → последние 7 дней. */
  games: GiftTrend;
  attempts: number;
  verdict: EffectVerdict;
}

/** Тот же вывод, что по темам ошибок, но в партиях «лучше» — наказываете чаще. */
export function giftEffect(attempts: readonly Attempt[], games: GiftTrend): GiftEffect {
  const mine = attempts.filter((a) => a.themes.includes('gift'));
  const half = Math.floor(mine.length / 2);
  const enough = half >= EFFECT_MIN_HALF;
  const earlier = enough ? count(mine.slice(0, half)) : null;
  const recent = enough ? count(mine.slice(mine.length - half)) : null;
  const trainingTrend = earlier && recent ? accuracyTrend(earlier, recent) : null;
  let verdict: EffectVerdict = 'unclear';
  if (games.trend === 'better')
    verdict = mine.length >= EFFECT_MIN_TRAINED ? 'works' : 'games-better';
  else if (games.trend === 'worse') verdict = 'worse';
  else if (trainingTrend === 'better') verdict = 'training-only';
  return { earlier, recent, trainingTrend, games, attempts: mine.length, verdict };
}
