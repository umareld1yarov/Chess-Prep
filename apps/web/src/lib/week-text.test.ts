import { describe, expect, it } from 'vitest';
import { giftsNote, lastDaysRange, scoreText, trainedDaysText, weekVerdict } from './week-text';

describe('week text', () => {
  it('диапазон недели в одном месяце и через границу месяцев', () => {
    expect(lastDaysRange(Date.UTC(2026, 11, 9, 12))).toBe('3–9 декабря');
    expect(lastDaysRange(Date.UTC(2026, 11, 3, 12))).toBe('27 ноября – 3 декабря');
  });

  it('счёт, дни и итог', () => {
    expect(scoreText(3, 1, 2)).toBe('+3 =1 −2');
    expect(trainedDaysText(2)).toBe('2 дня из 7');
    expect(trainedDaysText(5)).toBe('5 дней из 7');
    expect(weekVerdict(0, 0)).toContain('без партий');
    expect(weekVerdict(10, 0)).toContain('тренировки нет');
  });
});

describe('giftsNote', () => {
  it('сколько подарков упущено или почти все забраны', () => {
    expect(giftsNote({ total: 182, punished: 104 })).toContain('— 78 упущено.');
    expect(giftsNote({ total: 10, punished: 8 })).toBe('— почти все его ошибки вы наказываете.');
  });
});
