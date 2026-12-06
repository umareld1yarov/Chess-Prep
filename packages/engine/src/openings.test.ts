import { describe, expect, it } from 'vitest';
import { groupOpenings } from './openings';
import { scoreGames } from './scored-game';
import { makeGame, NOW } from './testing';

const DAY = 24 * 60 * 60 * 1000;
const ACCOUNTS = [
  { platform: 'lichess' as const, username: 'hero' },
  { platform: 'chesscom' as const, username: 'hero' },
];

describe('groupOpenings', () => {
  it('объединяет варианты одного дебюта с разных платформ', () => {
    const games = scoreGames(
      [
        makeGame({ opening: { eco: 'B90', name: 'Sicilian Defense: Najdorf Variation' } }),
        makeGame({
          platform: 'chesscom',
          opening: { eco: 'B22', name: 'Sicilian-Defense-Alapin-Variation-2...Nf6' },
        }),
        makeGame({ opening: { eco: 'C60', name: 'Ruy Lopez: Morphy Defense' } }),
      ],
      ACCOUNTS,
      NOW,
    );
    const openings = groupOpenings(games);
    expect(openings.map((o) => o.name)).toEqual(['Sicilian Defense', 'Ruy Lopez']);
    expect(openings[0]!.stats.games).toBe(2);
    expect(openings[0]!.ecoCodes).toEqual(['B90', 'B22']);
  });

  it('берёт самое точное написание названия', () => {
    const games = scoreGames(
      [
        makeGame({
          platform: 'chesscom',
          opening: { name: 'Kings-Indian-Defense-Normal-Variation' },
        }),
        makeGame({ opening: { name: "King's Indian Defense: Normal Variation" } }),
      ],
      ACCOUNTS,
      NOW,
    );
    expect(groupOpenings(games)).toHaveLength(1);
    expect(groupOpenings(games)[0]!.name).toBe("King's Indian Defense");
  });

  it('свежие партии весят больше в доле дебюта', () => {
    const games = scoreGames(
      [
        makeGame({ playedAt: NOW, opening: { name: 'Italian Game' } }),
        makeGame({ playedAt: NOW - 360 * DAY, opening: { name: 'Ruy Lopez' } }),
      ],
      ACCOUNTS,
      NOW,
    );
    const [first, second] = groupOpenings(games);
    expect(first!.name).toBe('Italian Game');
    expect(first!.share).toBeCloseTo(0.8);
    expect(second!.share).toBeCloseTo(0.2);
  });

  it('партии без названия идут в «Неизвестный дебют»', () => {
    const games = scoreGames([makeGame({ opening: undefined })], ACCOUNTS, NOW);
    expect(groupOpenings(games)[0]!.name).toBe('Неизвестный дебют');
  });
});
