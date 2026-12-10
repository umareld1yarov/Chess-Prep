import type { DailyReason, DailySession, MotifGroup } from '@chess-prep/engine';
import { formatDate, plural } from './format';
import { openingNameRu } from './opening-names';
import { FOCUS_LABEL } from './training-focus';

/** Почему позиция в сегодняшней тренировке — подпись над доской. */
export function reasonLabel(
  reason: DailyReason,
  habit: MotifGroup | null,
  playedAt: number,
  /** Дебют привычки — для «Привычка в дебюте». */
  family?: string,
): string {
  switch (reason) {
    case 'review':
      return 'Повтор: пора вспомнить';
    case 'habit':
      return `Главная привычка недели: ${habit ? FOCUS_LABEL[habit] : 'ошибки'}`;
    case 'opening':
      return `Привычка в дебюте${family ? `: ${openingNameRu(family)}` : ''}`;
    case 'gift':
      return 'Подарок соперника: вы часто их упускаете';
    case 'check':
      return 'Проверка перед ходом';
    case 'recent':
      return `Из свежей партии, ${formatDate(playedAt)}`;
    default:
      return 'Новая позиция из ваших ошибок';
  }
}

/** Из чего собрана тренировка: «4 повтора, 3 — фигуры без защиты, 2 проверки…». */
export function dailyParts(daily: Pick<DailySession, 'counts' | 'habit'>): string[] {
  const c = daily.counts;
  const parts = [
    c.review > 0 && `${c.review} ${plural(c.review, ['повтор', 'повтора', 'повторов'])}`,
    c.habit > 0 && daily.habit && `${c.habit} — ${FOCUS_LABEL[daily.habit]}`,
    c.opening > 0 && `${c.opening} — привычка в дебюте`,
    c.gift > 0 && `${c.gift} — подарки соперника`,
    c.check > 0 &&
      `${c.check} ${plural(c.check, ['проверка', 'проверки', 'проверок'])} перед ходом`,
    c.recent > 0 && `${c.recent} из последних партий`,
    c.fresh > 0 && `${c.fresh} ${plural(c.fresh, ['новая', 'новые', 'новых'])}`,
  ];
  return parts.filter((p): p is string => Boolean(p));
}

/** «≈ 12 минут»: около минуты на позицию. */
export const minutesLabel = (n: number) => `≈ ${n} ${plural(n, ['минута', 'минуты', 'минут'])}`;

export const daysLabel = (n: number) => `${n} ${plural(n, ['день', 'дня', 'дней'])}`;
