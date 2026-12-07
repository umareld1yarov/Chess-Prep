import { describe, expect, it } from 'vitest';
import { formatScore, parseInfo, whiteShare } from './uci-info';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

describe('parseInfo', () => {
  it('разбирает оценку, номер линии и переводит ходы в SAN', () => {
    const line = 'info depth 12 seldepth 15 multipv 2 score cp 31 nodes 1 pv e2e4 e7e5 g1f3';
    expect(parseInfo(line, START)).toEqual({
      multipv: 2,
      depth: 12,
      cp: 31,
      uci: ['e2e4', 'e7e5', 'g1f3'],
      san: ['e4', 'e5', 'Nf3'],
    });
  });

  it('оценку для чёрных переворачивает в оценку для белых', () => {
    const info = parseInfo('info depth 5 score mate 3 pv e7e5', AFTER_E4);
    expect(info).toMatchObject({ mate: -3, multipv: 1, san: ['e5'] });
  });

  it('обрывает линию на невозможном ходе и пропускает bound', () => {
    expect(parseInfo('info depth 5 score cp 10 pv e2e4 e2e4', START)?.san).toEqual(['e4']);
    expect(parseInfo('info depth 5 score cp 10 lowerbound pv e2e4', START)).toBeNull();
    expect(parseInfo('info string NNUE enabled', START)).toBeNull();
  });
});

describe('formatScore и whiteShare', () => {
  it('показывает пешки и мат', () => {
    expect(formatScore({ cp: 134 })).toBe('+1.3');
    expect(formatScore({ cp: -40 })).toBe('−0.4');
    expect(formatScore({ cp: 2 })).toBe('0.0');
    expect(formatScore({ mate: -2 })).toBe('#−2');
  });

  it('полоса: равенство посередине, мат — до края', () => {
    expect(whiteShare({ cp: 0 })).toBe(0.5);
    expect(whiteShare({ mate: 1 })).toBe(1);
    expect(whiteShare({ cp: -300 })).toBeLessThan(0.3);
  });
});
