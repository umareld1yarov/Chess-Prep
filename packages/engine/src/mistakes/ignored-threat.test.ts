import { describe, expect, it } from 'vitest';
import { existingThreat, passFen } from './ignored-threat';

// 1. e4 e5 2. Bc4 Nc6 3. Qh5 — угроза Qxf7# уже на доске; чёрные играют Nf6?? и получают мат.
const SCHOLAR = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
// 1. e4 e5 2. Nf3 — угроз нет; чёрные сами ставят ферзя под коня: Qg5?? Nxg5.
const QUIET = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';

describe('passFen', () => {
  it('передаёт ход сопернику и убирает взятие на проходе', () => {
    expect(passFen('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2')).toBe(
      'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2',
    );
  });

  it('под шахом — пропустить ход нельзя', () => {
    // 1. e4 f5 2. Qh5+ — чёрные под шахом.
    expect(passFen('rnbqkbnr/ppppp1pp/8/5p1Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2')).toBeNull();
  });
});

describe('existingThreat', () => {
  it('мат грозил ещё до хода — игрок не заметил угрозу', () => {
    const threat = existingThreat(SCHOLAR, 'Nf6', {
      type: 'allowed-mate',
      mateIn: 1,
      move: 'Qxf7#',
    });
    expect(threat).toEqual({
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 3 3',
      uci: 'h5f7',
      san: 'Qxf7#',
    });
  });

  it('фигуру поставили под бой самим ходом — угрозы до хода не было', () => {
    const motif = {
      type: 'hanging' as const,
      move: 'Nxg5',
      piece: 'q' as const,
      square: 'g5' as const,
    };
    expect(existingThreat(QUIET, 'Qg5', motif)).toBeNull();
  });

  it('свой упущенный шанс и неверный ход — не угроза', () => {
    expect(existingThreat(SCHOLAR, 'Nf6', { type: 'missed-capture', move: 'Qxh5' })).toBeNull();
    expect(existingThreat(SCHOLAR, 'Ke6', { type: 'allowed-mate', move: 'Qxf7#' })).toBeNull();
  });
});
