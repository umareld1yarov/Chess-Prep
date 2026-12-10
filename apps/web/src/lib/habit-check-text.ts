import { HABIT_CHECK_DAYS, type HabitCheck } from '@chess-prep/engine';
import { figurine } from './figurine';
import { plural } from './format';

export interface HabitCheckText {
  text: string;
  tone: 'good' | 'bad' | 'neutral';
}

const inGames = (n: number) => `в ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'партии' : 'партиях'}`;

/**
 * Перестал ли игрок играть привычный ход: «за 2 недели позиция была в 3 партиях — и ни разу
 * h6 (раньше — 6 из 6)». Позиции не было — проверим, когда встретится.
 */
export function habitCheckText(check: HabitCheck, san: string): HabitCheckText {
  const move = figurine(san);
  const { before, recent } = check;
  const was = before.reached > 0 ? ` (раньше — ${before.repeated} из ${before.reached})` : '';
  const period = `За последние ${HABIT_CHECK_DAYS} дней`;
  if (recent.reached === 0) {
    return {
      text: `${period} этой позиции в ваших партиях не было — проверим, когда встретится.`,
      tone: 'neutral',
    };
  }
  if (recent.repeated === 0) {
    return {
      text: `${period} позиция была ${inGames(recent.reached)} — и ни разу ${move}${was}. Привычка уходит.`,
      tone: 'good',
    };
  }
  return {
    text: `${period} — снова ${move} ${recent.repeated} ${plural(recent.repeated, ['раз', 'раза', 'раз'])} из ${recent.reached}${was}.`,
    tone: 'bad',
  };
}
