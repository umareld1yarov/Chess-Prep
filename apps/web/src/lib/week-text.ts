import type { GiftTrend } from '@chess-prep/engine';
import { plural } from './format';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_MONTH = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const DAY_ONLY = new Intl.DateTimeFormat('ru-RU', { day: 'numeric' });
const MONTH = new Intl.DateTimeFormat('ru-RU', { month: 'numeric' });

/** Последние 7 дней до `now`: «3–9 декабря» или «28 ноября – 4 декабря». */
export function lastDaysRange(now: number): string {
  const first = new Date(now - 6 * DAY_MS);
  const last = new Date(now);
  if (MONTH.format(first) === MONTH.format(last)) {
    return `${DAY_ONLY.format(first)}–${DAY_MONTH.format(last)}`;
  }
  return `${DAY_MONTH.format(first)} – ${DAY_MONTH.format(last)}`;
}

/** «+3 =1 −2» — счёт как на площадках. */
export const scoreText = (wins: number, draws: number, losses: number) =>
  `+${wins} =${draws} −${losses}`;

export const gamesWord = (n: number) => plural(n, ['партия', 'партии', 'партий']);

/** «2 дня из 7» — сколько дней недели занимался. */
export const trainedDaysText = (n: number) => `${n} ${plural(n, ['день', 'дня', 'дней'])} из 7`;

/** Итог недели одной фразой — по счёту и тренировке. */
export function weekVerdict(games: number, trainedDays: number): string {
  if (games === 0 && trainedDays === 0)
    return 'Неделя без партий и тренировок — начните с одной партии.';
  if (games === 0) return 'Партий не было, но вы тренировались — хорошая подготовка.';
  if (trainedDays === 0) {
    return 'Партии были, а тренировок не было: 10 минут в день на свои ошибки — и через пару недель проверим, стали ли они реже.';
  }
  if (trainedDays >= 5) return 'Почти каждый день с тренировкой — отличный ритм, держите его.';
  return 'Играли и тренировались — держите ритм: короткая тренировка каждый день.';
}

/** Подарки соперника за неделю: «— 78 упущено. После каждого его хода…» или «почти все забираете». */
export function giftsNote({ total, punished }: { total: number; punished: number }): string {
  const missed = total - punished;
  if (missed * 5 <= total) return '— почти все его ошибки вы наказываете.';
  return `— ${missed} упущено. После каждого его хода спросите себя: что он оставил без защиты?`;
}

const share = (g: { total: number; punished: number }) =>
  `${Math.round((g.punished / g.total) * 100)}%`;

/** «Лучше, чем за 4 недели до этого: было 52%, стало 70%»; мало данных — пусто. */
export function giftsTrendText(t: GiftTrend): string | null {
  if (t.trend === null) return null;
  const numbers = `было ${share(t.earlier)}, стало ${share(t.recent)}`;
  if (t.trend === 'better') return `Лучше, чем за 4 недели до этого: ${numbers}.`;
  if (t.trend === 'worse') return `Хуже, чем за 4 недели до этого: ${numbers}.`;
  return `За 4 недели до этого ${numbers}: разница пока может быть случайной.`;
}
