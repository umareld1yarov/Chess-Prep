import { describe, expect, it } from 'vitest';
import { punishAdvice } from './punish-text';

describe('punishAdvice', () => {
  it('совет по доле наказанных ошибок, мало данных — без вывода', () => {
    expect(punishAdvice({ total: 10, punished: 1 })).toBeNull();
    expect(punishAdvice({ total: 40, punished: 12 })).toContain('второй шанс');
    expect(punishAdvice({ total: 40, punished: 30 })).toContain('почти всегда');
    expect(punishAdvice({ total: 40, punished: 22 })).toContain('каждую вторую');
  });
});
