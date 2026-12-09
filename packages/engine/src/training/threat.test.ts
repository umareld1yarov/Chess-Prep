import { describe, expect, it } from 'vitest';
import { ideaOf, threatOf } from './threat';

// 1. e4 e5 2. Bc4 Nc6 3. Qh5 — чёрные играют Nf6?? и получают мат Qxf7#.
const BEFORE = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';

describe('threatOf', () => {
  it('даёт позицию после ошибки и наказание соперника', () => {
    const threat = threatOf(BEFORE, 'Nf6', { type: 'allowed-mate', mateIn: 1, move: 'Qxf7#' });
    expect(threat).toEqual({
      fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
      playedUci: 'g8f6',
      uci: 'h5f7',
      san: 'Qxf7#',
    });
  });

  it('упущенный свой шанс и ошибка без ответа соперника — не угроза', () => {
    expect(threatOf(BEFORE, 'Nf6', { type: 'missed-capture', move: 'Qxh5' })).toBeNull();
    expect(threatOf(BEFORE, 'Nf6', { type: 'hanging' })).toBeNull();
    expect(threatOf(BEFORE, 'Nf6', { type: 'fork', move: 'Ke3' })).toBeNull();
  });
});

describe('ideaOf', () => {
  const moves = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'];
  const motif = { type: 'allowed-mate' as const, mateIn: 1, move: 'Qxf7#', ignored: true };

  it('угроза до хода: позиция с ходом соперника, его последний ход и угроза', () => {
    expect(ideaOf(moves, 5, BEFORE, 'Nf6', motif)).toEqual({
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 3 3',
      playedUci: 'd1h5',
      lastSan: 'Qh5',
      uci: 'h5f7',
      san: 'Qxf7#',
    });
    // Такая позиция не идёт в «Проверку перед ходом»: угрозу создал не ход игрока.
    expect(threatOf(BEFORE, 'Nf6', motif)).toBeNull();
  });

  it('угрозу создал сам ход — не для этого режима', () => {
    expect(ideaOf(moves, 5, BEFORE, 'Nf6', { ...motif, ignored: false })).toBeNull();
  });
});
