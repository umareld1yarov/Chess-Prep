import { describe, expect, it } from 'vitest';
import type { FastErrors } from '@chess-prep/engine';
import { fastText } from './fast-text';

const f = (o: Partial<FastErrors>): FastErrors => ({
  timeClass: 'rapid',
  threshold: 6,
  fastMoves: 200,
  fastErrors: 20,
  slowMoves: 800,
  slowErrors: 32,
  significant: true,
  ...o,
});

describe('fastText', () => {
  it('спешка с выводом, без вывода и мало данных', () => {
    expect(fastText(f({}))).toMatchObject({
      title: 'Спешите — ошибаетесь в 2,5 раза чаще',
      tone: 'bad',
    });
    expect(fastText(f({}))?.text).toContain(
      'Ошибок на 100 ходов: 10,0, когда ходите быстрее 6 с, и 4,0, когда думаете',
    );
    expect(fastText(f({ significant: false })).tone).toBe('ok');
    expect(fastText(f({ significant: false, fastErrors: 4 })).text).toContain('даже реже');
    expect(fastText(f({ fastMoves: 30 })).title).toBe('Недостаточно данных');
  });
});
