import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatLine,
  gamesLabel,
  inGamesLabel,
  moveLabel,
  ofGamesLabel,
  ofPositionsLabel,
  percent,
  positionsWord,
  ofAnalyzedLabel,
} from './format';

describe('format', () => {
  it('склоняет «партия»', () => {
    expect([1, 2, 5, 11, 21, 22, 112].map(gamesLabel)).toEqual([
      '1 партия',
      '2 партии',
      '5 партий',
      '11 партий',
      '21 партия',
      '22 партии',
      '112 партий',
    ]);
  });

  it('склоняет «позиция» (было «3 позиций из ваших ошибок»)', () => {
    expect([1, 3, 5, 377].map((n) => `${n} ${positionsWord(n)}`)).toEqual([
      '1 позиция',
      '3 позиции',
      '5 позиций',
      '377 позиций',
    ]);
    expect([1, 4, 21].map(ofPositionsLabel)).toEqual(['1 позиции', '4 позиций', '21 позиции']);
  });

  it('нумерует ходы', () => {
    expect(moveLabel(1, 'e4')).toBe('1. e4');
    expect(moveLabel(2, 'c5')).toBe('1… c5');
    expect(moveLabel(5, 'Bb5')).toBe('3. Bb5');
  });

  it('пишет дату без текущего года', () => {
    const now = new Date(2026, 11, 11).getTime();
    expect(formatDate(new Date(2026, 11, 4).getTime(), now)).toBe('4 дек.');
    expect(formatDate(new Date(2025, 11, 4).getTime(), now)).toBe('4 дек. 2025 г.');
  });

  it('округляет проценты', () => {
    expect(percent(0.625)).toBe('63%');
  });

  it('записывает линию с номерами ходов', () => {
    expect(formatLine(['e4', 'c5', 'Nf3'])).toBe('1. e4 c5 2. Nf3');
    expect(formatLine(['d4'])).toBe('1. d4');
  });

  it('склоняет «на основе … партий»', () => {
    expect([1, 3, 5, 51].map(ofGamesLabel)).toEqual([
      '1 партии',
      '3 партий',
      '5 партий',
      '51 партии',
    ]);
  });

  it('склоняет «в … партиях»', () => {
    expect([1, 3, 5, 21].map(inGamesLabel)).toEqual([
      '1 партии',
      '3 партиях',
      '5 партиях',
      '21 партии',
    ]);
  });
});

describe('ofAnalyzedLabel', () => {
  it('из 1 разобранной партии, из 5 разобранных партий', () => {
    expect(ofAnalyzedLabel(1)).toBe('1 разобранной партии');
    expect(ofAnalyzedLabel(21)).toBe('21 разобранной партии');
    expect(ofAnalyzedLabel(5)).toBe('5 разобранных партий');
  });
});
