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

const slot = (s: RepertoireSlot['slot'], openings: MyOpening[]): RepertoireSlot => ({
  slot: s,
  color: s === 'white' ? 'white' : 'black',
  games: openings.reduce((n, x) => n + x.games, 0),
  points: openings.reduce((n, x) => n + x.points, 0),
  openings,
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
    expect(a?.text).toContain('Чёрными против 1.e4 больше всего очков уходит');
    expect(a?.text).toContain('набрано 25% — а обычно чёрными 50%');
  });

  it('белыми много разных дебютов — выбрать один', () => {
    const a = repertoireAdvice([
      slot('white', [
        o('Italian Game', 4, 2),
        o('Nimzo-Larsen Attack', 4, 2),
        o('Vienna Game', 2, 1),
        o('London System', 2, 1),
      ]),
    ]);
    expect(a).toMatchObject({ kind: 'scattered', opening: { family: 'Italian Game' } });
    expect(a?.text).toContain('Белыми за 12 партий у вас 4 разных дебюта');
  });

  it('иначе — самый частый; мало партий — без совета', () => {
    expect(repertoireAdvice([slot('d4', [o("Queen's Gambit Declined", 4, 2)])])).toMatchObject({
      kind: 'main',
    });
    expect(repertoireAdvice([slot('white', [o('Italian Game', 2, 1)])])).toBeNull();
  });
});
