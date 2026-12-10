import { describe, expect, it } from 'vitest';
import { sessionNext } from './training-next';

describe('sessionNext', () => {
  it('ошибки партии — назад к этой партии и на тренировку на сегодня', () => {
    expect(sessionNext('chesscom=Umar', { game: 'abc-1' })).toEqual([
      { href: '/me?chesscom=Umar&game=abc-1#last-game', label: '← К партии' },
      { href: '/train?chesscom=Umar', label: 'Тренировка на сегодня', primary: true },
    ]);
  });

  it('ошибки недели — к итогам недели; обычная сессия — без кнопок', () => {
    expect(sessionNext('lichess=x', { week: true })?.[0]).toEqual({
      href: '/me/week?lichess=x',
      label: '← Итоги недели',
    });
    expect(sessionNext('lichess=x', {})).toBeUndefined();
  });
});
