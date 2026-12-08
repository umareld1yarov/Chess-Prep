import { describe, expect, it } from 'vitest';
import { figurine, figurineText } from './figurine';

describe('фигурки вместо букв', () => {
  it('ход и превращение', () => {
    expect(figurine('Nf3')).toBe('♘f3');
    expect(figurine('Qxe1#')).toBe('♕xe1#');
    expect(figurine('e8=Q+')).toBe('e8=♕+');
    expect(figurine('25. Rf1')).toBe('25. ♖f1');
    expect(figurine('O-O')).toBe('O-O');
  });

  it('в тексте меняются только ходы', () => {
    expect(figurineText('Конь на e5 остался без защиты — Nxe5.')).toBe(
      'Конь на e5 остался без защиты — ♘xe5.',
    );
    expect(figurineText('Вилка Qb3+: под ударом король и ладья.')).toBe(
      'Вилка ♕b3+: под ударом король и ладья.',
    );
  });
});
