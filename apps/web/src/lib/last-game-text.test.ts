import { describe, expect, it } from 'vitest';
import { errorsText, giftsText, mistakeMoves, momentClockText, spentText } from './last-game-text';

describe('тексты последней партии', () => {
  it('подарки соперника', () => {
    expect(giftsText(undefined)).toBeNull();
    expect(giftsText({ total: 0, punished: 0 })).toBeNull();
    expect(giftsText({ total: 3, punished: 1 })).toBe('Наказали его ошибки: 1 из 3');
    expect(giftsText({ total: 2, punished: 2 })).toBe('Наказали все его ошибки: 2 из 2');
  });

  it('время на ход', () => {
    expect(spentText(2.4)).toBe('2 с');
    expect(spentText(65)).toBe('1 мин 05 с');
    expect(momentClockText({ spent: 2, left: 462, fast: true })).toBe(
      'Сыграно за 2 с, на часах было 7:42',
    );
  });

  it('ошибки стороны', () => {
    expect(errorsText({ blunders: 0, mistakes: 0 })).toBe('без ошибок и зевков');
  });
});

describe('mistakeMoves', () => {
  it('сыгранный ход и лучший — плашками с номером хода', () => {
    expect(mistakeMoves({ ply: 48, san: 'Bb4', bestSan: 'b4' }, 'Он')).toEqual([
      { who: 'Он', move: '25. Bb4', tone: 'bad' },
      { who: 'Лучше', move: '25. b4', tone: 'good' },
    ]);
    expect(mistakeMoves({ ply: 29, san: 'Nf2+' })).toEqual([
      { who: 'Вы', move: '15… Nf2+', tone: 'bad' },
    ]);
  });
});
