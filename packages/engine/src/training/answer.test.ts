import { describe, expect, it } from 'vitest';
import { judgeAnswer } from './answer';

describe('judgeAnswer', () => {
  it('почти равный ход засчитывается, заметно худший — нет', () => {
    expect(judgeAnswer({ cp: 150 }, { cp: 130 }, 'white').kind).toBe('good');
    expect(judgeAnswer({ cp: 150 }, { cp: -50 }, 'white').kind).toBe('wrong');
  });

  it('для чёрных лучше — меньше', () => {
    expect(judgeAnswer({ cp: -200 }, { cp: -180 }, 'black').kind).toBe('good');
    expect(judgeAnswer({ cp: -200 }, { cp: 100 }, 'black')).toMatchObject({ kind: 'wrong' });
  });

  it('любой мат засчитывается, медленный — с пометкой', () => {
    expect(judgeAnswer({ checkmate: true }, { mate: 3 }, 'white')).toEqual({
      kind: 'good',
      loss: 0,
      slowerMate: true,
    });
    expect(judgeAnswer({ mate: -2 }, { checkmate: true }, 'black').slowerMate).toBe(false);
  });

  it('упустить мат и остаться с небольшим перевесом — ошибка', () => {
    expect(judgeAnswer({ checkmate: true }, { cp: 300 }, 'white').kind).toBe('wrong');
    // Мат соперника в пользу другой стороны — тоже ошибка.
    expect(judgeAnswer({ cp: 50 }, { mate: -4 }, 'white').kind).toBe('wrong');
  });

  it('в выигранной позиции другой выигрывающий ход засчитывается', () => {
    expect(judgeAnswer({ cp: 900 }, { cp: 800 }, 'white').kind).toBe('good');
  });
});
