import { describe, expect, it } from 'vitest';
import { dailyParts, daysLabel, minutesLabel, reasonLabel } from './daily-text';

const counts = { review: 0, habit: 0, opening: 0, gift: 0, check: 0, recent: 0, fresh: 0 };

describe('daily-text', () => {
  it('состав тренировки: склонения, пустые виды не пишем', () => {
    expect(
      dailyParts({
        counts: { review: 1, habit: 3, opening: 1, gift: 2, check: 1, recent: 3, fresh: 5 },
        habit: 'hanging',
      }),
    ).toEqual([
      '1 повтор',
      '3 — фигуры без защиты',
      '1 — привычка в дебюте',
      '2 — подарки соперника',
      '1 проверка перед ходом',
      '3 из последних партий',
      '5 новых',
    ]);
    expect(dailyParts({ counts: { ...counts, review: 2, fresh: 1 }, habit: null })).toEqual([
      '2 повтора',
      '1 новая',
    ]);
    // Без главной привычки её позиции не подписываем «— ошибки»: такой строки просто нет.
    expect(dailyParts({ counts: { ...counts, habit: 3 }, habit: null })).toEqual([]);
  });

  it('минуты и дни', () => {
    expect([1, 3, 12, 21].map(minutesLabel)).toEqual([
      '≈ 1 минута',
      '≈ 3 минуты',
      '≈ 12 минут',
      '≈ 21 минута',
    ]);
    expect([1, 2, 5, 11].map(daysLabel)).toEqual(['1 день', '2 дня', '5 дней', '11 дней']);
  });

  it('почему позиция здесь', () => {
    expect(reasonLabel('habit', 'tactics', 0)).toBe('Главная привычка недели: вилки и связки');
    expect(reasonLabel('habit', null, 0)).toBe('Главная привычка недели: ошибки');
    expect(reasonLabel('review', null, 0)).toBe('Повтор: пора вспомнить');
    expect(reasonLabel('recent', null, Date.UTC(2026, 11, 9, 12))).toMatch(
      /^Из свежей партии, 9 дек/,
    );
    expect(reasonLabel('fresh', null, 0)).toBe('Новая позиция из ваших ошибок');
  });
});
