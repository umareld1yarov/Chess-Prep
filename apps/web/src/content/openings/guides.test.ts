import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { GUIDES, guideBySlug } from './index';

/** Сыграть ходы от начальной позиции; ошибка — какой ход не по правилам. */
function play(moves: readonly string[]): Chess {
  const chess = new Chess();
  for (const [i, san] of moves.entries()) {
    try {
      chess.move(san);
    } catch {
      throw new Error(`ход ${i + 1} «${san}» невозможен после ${moves.slice(0, i).join(' ')}`);
    }
    // Шах и мат в записи — настоящие: chess.js их не проверяет.
    if (san.endsWith('+') && !chess.inCheck()) throw new Error(`«${san}» — не шах`);
    if (san.endsWith('#') && !chess.isCheckmate()) throw new Error(`«${san}» — не мат`);
    if (!/[+#]$/.test(san) && chess.inCheck()) throw new Error(`«${san}» — шах без +`);
  }
  return chess;
}

describe('дебюты', () => {
  it('у всех разные адреса, и каждый находится по адресу', () => {
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(GUIDES.length);
    for (const g of GUIDES) expect(guideBySlug(g.slug)).toBe(g);
  });

  for (const g of GUIDES) {
    describe(g.name, () => {
      it('основная линия — по правилам, и ход за нужную сторону', () => {
        const chess = play(g.line.map((m) => m.san));
        // Дебют чёрных начинается с хода белых, который в нём указан.
        if (g.against) expect(g.line[0]?.san).toBe(g.against);
        expect(chess.history().length).toBe(g.line.length);
      });

      it('важные моменты — по правилам, мат — действительно мат', () => {
        for (const m of g.moments) {
          const chess = play(m.moves);
          if (m.mate) expect(chess.isCheckmate(), m.title).toBe(true);
          else expect(chess.isCheckmate(), m.title).toBe(false);
        }
      });

      it('идей 3–5, есть цель, когда работает и когда нет', () => {
        expect(g.ideas.length).toBeGreaterThanOrEqual(3);
        expect(g.ideas.length).toBeLessThanOrEqual(5);
        expect(g.goal.length).toBeGreaterThan(0);
        expect(g.works.length).toBeGreaterThan(0);
        expect(g.fails.length).toBeGreaterThan(0);
      });
    });
  }
});
