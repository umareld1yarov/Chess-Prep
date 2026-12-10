import type { ExpectedLine } from '@chess-prep/engine';
import { describe, expect, it } from 'vitest';
import { lineEndText } from './matchup-text';

const line = (plies: number, end: ExpectedLine['end']) =>
  ({ moves: Array.from({ length: plies }, () => ({})), end }) as ExpectedLine;

describe('lineEndText', () => {
  it('номер следующего хода — после последнего хода линии', () => {
    // 1. e4 e5 2. Nf3 — следующий ход чёрных: 2… Nc6.
    expect(lineEndText(line(3, { kind: 'unknown-move', san: 'Nc6', by: 'opponent' }))).toBe(
      'Дальше соперник обычно играет 2… Nc6, а у вас после этого хода почти нет партий — это малознакомая для вас позиция, разберите её.',
    );
    expect(lineEndText(line(4, { kind: 'unknown-move', san: 'Bb5', by: 'me' }))).toContain(
      'Дальше вы обычно играете 3. Bb5',
    );
  });

  it('у кого нет продолжения и конец дерева', () => {
    expect(lineEndText(line(2, { kind: 'no-data', side: 'me' }))).toContain('у вас нет');
    expect(lineEndText(line(2, { kind: 'no-data', side: 'opponent' }))).toContain('у соперника');
    expect(lineEndText(line(12, { kind: 'depth' }))).toContain('оба хорошо её знаете');
  });
});
