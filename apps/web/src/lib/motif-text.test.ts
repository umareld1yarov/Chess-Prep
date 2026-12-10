import { describe, expect, it } from 'vitest';
import { motifSentence } from './motif-text';

describe('motifSentence', () => {
  it('фигура без защиты: род фигуры, «поставлен под бой» и «остался под ударом»', () => {
    expect(
      motifSentence({ type: 'hanging', piece: 'b', square: 'b4', justMoved: true, move: '♕xb4' }),
    ).toBe('Слон на b4 поставлен под бой — ♕xb4.');
    expect(
      motifSentence({ type: 'hanging', piece: 'r', square: 'a1', undefended: true, move: 'Bxa1' }),
    ).toBe('Ладья на a1 осталась без защиты — Bxa1.');
    expect(motifSentence({ type: 'hanging', piece: 'n', square: 'c3' })).toBe(
      'Конь на c3 остался под ударом.',
    );
  });

  it('вилка и связка: кто под ударом и с кем связана фигура', () => {
    const targets = [
      { piece: 'k' as const, square: 'g8' as const },
      { piece: 'r' as const, square: 'a8' as const },
      { piece: 'q' as const, square: 'd8' as const },
    ];
    expect(motifSentence({ type: 'fork', move: 'Nc7+', targets })).toBe(
      'Вилка Nc7+: под ударом король, ладья и ферзь.',
    );
    expect(
      motifSentence({
        type: 'pin',
        move: 'Bxe6',
        piece: 'p',
        square: 'f7',
        targets: [{ piece: 'k', square: 'g8' }],
      }),
    ).toBe('Связка Bxe6: пешка на f7 связана с королём.');
  });

  it('мат: «ход под мат» с ходом партии, мат в несколько ходов и упущенный мат', () => {
    expect(motifSentence({ type: 'allowed-mate', move: 'Qh7#' }, 'f6')).toBe(
      'После хода f6 соперник ставит мат — Qh7#.',
    );
    expect(motifSentence({ type: 'allowed-mate', mateIn: 3, move: 'Qh5' })).toBe(
      'После этого хода соперник ставит мат в 3 хода, начиная с Qh5.',
    );
    expect(motifSentence({ type: 'missed-mate', move: 'Qf7#' })).toBe('Был мат в один ход: Qf7#.');
    expect(motifSentence({ type: 'missed-mate' })).toBe('Был мат.');
    expect(motifSentence({ type: 'missed-mate', mateIn: 5, move: 'Rd8+' })).toBe(
      'Был мат в 5 ходов, первый ход — Rd8+.',
    );
  });

  it('размен, не забранная фигура, своя вилка; без вида — null', () => {
    expect(
      motifSentence({
        type: 'bad-trade',
        piece: 'q',
        move: 'Qxe7',
        targets: [{ piece: 'n', square: 'e7' }],
      }),
    ).toBe('Невыгодный размен: ферзь отдан за коня — Qxe7.');
    expect(motifSentence({ type: 'missed-capture', piece: 'r', square: 'h8', move: 'Bxh8' })).toBe(
      'Можно было забрать ладью на h8: Bxh8.',
    );
    expect(
      motifSentence({
        type: 'missed-fork',
        move: 'Nf7',
        targets: [
          { piece: 'q', square: 'd8' },
          { piece: 'r', square: 'h8' },
        ],
      }),
    ).toBe('Была своя вилка Nf7: под ударом ферзь и ладья.');
    expect(motifSentence({ type: 'other' })).toBeNull();
  });
});
