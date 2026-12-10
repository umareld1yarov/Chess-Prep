import type { RepertoireReport } from '@chess-prep/engine';
import { describe, expect, it } from 'vitest';
import { mergeOpenings } from './openings-merge';
import { spots } from './steer';

type Section = RepertoireReport['sections'][number];

const opening = (name: string, wins: number, draws: number, losses: number) =>
  ({
    name,
    stats: { games: wins + draws + losses, wins, draws, losses },
  }) as unknown as Section['openings'][number];

const section = (over: Partial<Section>): Section =>
  ({
    color: 'white',
    timeClass: 'blitz',
    games: 0,
    insufficientData: false,
    score: 0.5,
    openings: [],
    tree: [],
    weaknesses: [],
    ...over,
  }) as Section;

const report = (sections: Section[]) => ({ sections }) as unknown as RepertoireReport;

describe('mergeOpenings', () => {
  it('складывает контроли и цвета по названию, от 5 партий, частые первыми', () => {
    const { rows, baseline } = mergeOpenings(
      report([
        section({
          openings: [opening('Italian Game', 2, 0, 1), opening('London System', 1, 0, 0)],
        }),
        section({
          color: 'black',
          timeClass: 'rapid',
          openings: [opening('Italian Game', 1, 2, 1), opening('Sicilian Defense', 3, 1, 2)],
        }),
      ]),
    );
    expect(rows).toEqual([
      { name: 'Italian Game', games: 7, points: 4 },
      { name: 'Sicilian Defense', games: 6, points: 3.5 },
    ]);
    expect(baseline).toBeCloseTo(8.5 / 14);
  });

  it('партий нет — обычного результата нет', () => {
    expect(mergeOpenings(report([]))).toEqual({ rows: [], baseline: null });
  });
});

describe('spots', () => {
  const weakness = (gap: number) => ({ baseline: 0.5, adjustedScore: 0.5 - gap });

  it('слабые линии всех секций, худшие первыми, без секций с малыми данными, не больше 4', () => {
    const result = spots(
      report([
        section({ weaknesses: [weakness(0.1), weakness(0.3)] as never }),
        section({ color: 'black', weaknesses: [weakness(0.2), weakness(0.05)] as never }),
        section({ insufficientData: true, weaknesses: [weakness(0.9)] as never }),
      ]),
    );
    expect(result.map((s) => [s.color, Math.round((0.5 - s.w.adjustedScore) * 100) / 100])).toEqual(
      [
        ['white', 0.3],
        ['black', 0.2],
        ['white', 0.1],
        ['black', 0.05],
      ],
    );
  });
});
