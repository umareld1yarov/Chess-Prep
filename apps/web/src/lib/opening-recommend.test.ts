import { describe, expect, it } from 'vitest';
import type { RepertoireReport } from '@chess-prep/engine';
import { guideMarks, openingAdvice } from './opening-recommend';

const stat = (
  name: string,
  wins: number,
  losses: number,
  variations: { name: string; games: number }[] = [],
) => ({
  name,
  ecoCodes: [],
  variations,
  share: 0,
  stats: { games: wins + losses, wins, draws: 0, losses, weight: 1, score: 0 },
  openingErrors: { analyzedGames: 0, errors: 0, perGame: null },
});

const report = (white: ReturnType<typeof stat>[], black: ReturnType<typeof stat>[] = []) =>
  ({
    sections: [
      { color: 'white', openings: white },
      { color: 'black', openings: black },
    ],
  }) as unknown as RepertoireReport;

describe('openingAdvice', () => {
  it('советует дебют, где вы отстаёте от обычного результата этим цветом', () => {
    const r = report(
      [stat('Italian Game', 2, 4), stat('Ruy Lopez', 8, 2)],
      [stat('Caro-Kann Defense', 3, 3)],
    );
    expect(openingAdvice(r)).toMatchObject({ guide: { slug: 'italian' }, behind: true });
  });

  it('нигде не отстаёте — самый частый дебют', () => {
    const r = report([stat('London System', 3, 3)], [stat('Caro-Kann Defense', 4, 4)]);
    expect(openingAdvice(r)).toMatchObject({ guide: { slug: 'caro-kann' }, behind: false });
  });

  it('меньше 5 партий в дебютах раздела — совета нет', () => {
    expect(openingAdvice(report([stat('Italian Game', 2, 2)]))).toBeNull();
  });
});

describe('guideMarks', () => {
  it('у семейства — партии и счёт от 5 партий, у варианта — только его партии без счёта', () => {
    const marks = guideMarks(
      report([stat('Italian Game', 2, 4, [{ name: 'Evans Gambit', games: 2 }])]),
    );
    expect(marks.get('italian')).toEqual({ games: 6, score: 2 / 6 });
    expect(marks.get('evans-gambit')).toEqual({ games: 2, score: null });
    expect(marks.has('london')).toBe(false);
  });
});
