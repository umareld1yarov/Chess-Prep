import { describe, expect, it } from 'vitest';
import type { RepertoireReport } from '@chess-prep/engine';
import { guideBySlug } from '../content/openings';
import { guideStats } from './opening-guide-stats';

const stat = (
  name: string,
  wins: number,
  losses: number,
  variations = [] as { name: string; games: number }[],
) => ({
  name,
  ecoCodes: [],
  variations,
  share: 0,
  stats: { games: wins + losses, wins, draws: 0, losses, weight: 1, score: 0 },
  openingErrors: { analyzedGames: wins + losses, errors: wins + losses, perGame: 1 },
});

const report = {
  sections: [
    {
      color: 'white',
      openings: [
        stat('Italian Game', 3, 1, [{ name: 'Evans Gambit', games: 2 }]),
        stat('London System', 1, 3),
      ],
    },
    { color: 'black', openings: [stat('Italian Game', 0, 5)] },
  ],
} as unknown as RepertoireReport;

describe('guideStats', () => {
  it('партии того же цвета в семействе, обычный результат этим цветом и вариант', () => {
    const evans = guideBySlug('evans-gambit');
    if (!evans) throw new Error('нет гамбита Эванса');
    expect(guideStats(report, evans)).toEqual({
      games: 4,
      score: 0.75,
      baseline: 0.5,
      variationGames: 2,
      errorsPerGame: 1,
    });
  });

  it('нет партий в дебюте — 0 партий, без ошибок', () => {
    const caro = guideBySlug('caro-kann');
    if (!caro) throw new Error('нет Каро — Канн');
    expect(guideStats(report, caro)).toMatchObject({
      games: 0,
      variationGames: null,
      errorsPerGame: null,
    });
  });
});
