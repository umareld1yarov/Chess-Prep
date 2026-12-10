import { describe, expect, it } from 'vitest';
import type { MistakeMotif } from '@chess-prep/engine';
import { puzzleHint } from './puzzle-hint';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const other: MistakeMotif = { type: 'other' };

describe('puzzleHint', () => {
  it('мат в один ход', () => {
    // Детский мат: Фh5xf7#.
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    expect(puzzleHint({ fen, bestUci: 'h5f7', motif: other })).toEqual({
      idea: 'Здесь есть мат в один ход.',
      from: 'h5',
      piece: 'ферзь',
    });
  });

  it('упущенный мат в несколько ходов, вилка, взятие, угроза, обычный ход', () => {
    const mate: MistakeMotif = { type: 'missed-mate', mateIn: 3 };
    expect(puzzleHint({ fen: START, bestUci: 'g1f3', motif: mate })?.idea).toBe(
      'Здесь есть мат в 3 хода.',
    );
    const fork: MistakeMotif = { type: 'missed-fork' };
    expect(puzzleHint({ fen: START, bestUci: 'g1f3', motif: fork })?.idea).toContain('вилку');
    const capture = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2';
    expect(puzzleHint({ fen: capture, bestUci: 'e4d5', motif: other })).toMatchObject({
      idea: 'Посмотрите на взятия: что-то можно забрать.',
      piece: 'пешка',
    });
    const ignored: MistakeMotif = { type: 'hanging', ignored: true };
    expect(puzzleHint({ fen: START, bestUci: 'g1f3', motif: ignored })?.idea).toContain('угроза');
    expect(puzzleHint({ fen: START, bestUci: 'g1f3', motif: other })).toMatchObject({
      idea: 'Перед ходом проверьте: что под ударом у вас и у соперника?',
      from: 'g1',
      piece: 'конь',
    });
  });

  it('невозможный ход движка — подсказки нет', () => {
    expect(puzzleHint({ fen: START, bestUci: 'e2e5', motif: other })).toBeNull();
  });
});
