import { describe, expect, it } from 'vitest';
import type { MyOpening, RepertoireSlot } from '@chess-prep/engine';
import { repertoireAdvice } from './my-openings-advice';

const o = (family: string, games: number, points: number): MyOpening => ({
  family,
  games,
  points,
  analyzed: 0,
  errors: 0,
  lastPlayed: 0,
});

const sum = (list: { games: number; points: number }[]) => ({
  games: list.reduce((n, x) => n + x.games, 0),
  points: list.reduce((n, x) => n + x.points, 0),
});

const slot = (
  s: RepertoireSlot['slot'],
  openings: MyOpening[],
  firstMoves: RepertoireSlot['firstMoves'] = [],
): RepertoireSlot => ({
  slot: s,
  color: s === 'white' ? 'white' : 'black',
  ...sum(openings),
  openings,
  firstMoves,
});

describe('repertoireAdvice', () => {
  it('больше всего очков уходит — от 5 партий и хуже обычного цветом', () => {
    const a = repertoireAdvice([
      slot('white', [o('London System', 10, 6)]),
      slot('e4', [o('Sicilian Defense', 8, 2), o('French Defense', 8, 6)]),
    ]);
    expect(a).toMatchObject({
      kind: 'losing',
      slot: 'e4',
      opening: { family: 'Sicilian Defense' },
    });
    expect(a?.text).toContain('Чёрными против 1.e4 больше всего очков уходит, когда на доске');
    expect(a?.text).toContain('набрано 25% — а обычно чёрными 50%');
  });

  it('«редкие ответы» (1.e4 и что угодно) не советуем, даже если там теряете', () => {
    const a = repertoireAdvice([
      slot('white', [o("King's Pawn Opening", 6, 1), o('Italian Game', 6, 4)]),
    ]);
    expect(a).toMatchObject({ kind: 'main', opening: { family: 'Italian Game' } });
  });

  it('белыми разные первые ходы — выбрать один', () => {
    const fm = (move: string, games: number) => ({ move, games, points: games / 2, openings: [] });
    const a = repertoireAdvice([
      slot(
        'white',
        [o('Italian Game', 5, 2.5), o('London System', 4, 2), o('Nimzo-Larsen Attack', 3, 1.5)],
        [fm('e4', 5), fm('d4', 4), fm('b3', 3)],
      ),
    ]);
    expect(a).toMatchObject({ kind: 'scattered', opening: { family: 'Italian Game' } });
    expect(a?.text).toContain('Белыми вы начинаете по-разному: 1.e4 — 5, 1.d4 — 4, 1.b3 — 3');
  });

  it('мало партий — без совета', () => {
    expect(repertoireAdvice([slot('white', [o('Italian Game', 2, 1)])])).toBeNull();
  });
});
