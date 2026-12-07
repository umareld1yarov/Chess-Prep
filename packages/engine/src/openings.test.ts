import { describe, expect, it } from 'vitest';
import { groupOpenings } from './openings';
import { scoreGames } from './scored-game';
import { makeGame, NOW } from './testing';

const DAY = 24 * 60 * 60 * 1000;
const ACCOUNTS = [
  { platform: 'lichess' as const, username: 'hero' },
  { platform: 'chesscom' as const, username: 'hero' },
];
const NAJDORF = 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'.split(' ');
const ALAPIN = 'e4 c5 c3'.split(' ');
const RUY = 'e4 e5 Nf3 Nc6 Bb5'.split(' ');

describe('groupOpenings', () => {
  it('объединяет партии с разных платформ по позиции, а не по названию платформы', () => {
    const games = scoreGames(
      [
        makeGame({ moves: NAJDORF, opening: { name: 'Sicilian Defense: Najdorf Variation' } }),
        makeGame({
          platform: 'chesscom',
          moves: ALAPIN,
          opening: { name: 'Sicilian-Defense-Alapin' },
        }),
        makeGame({ moves: NAJDORF, opening: undefined }),
        makeGame({ moves: RUY }),
      ],
      ACCOUNTS,
      NOW,
    );
    const [sicilian, ruy] = groupOpenings(games);
    expect(sicilian).toMatchObject({ name: 'Sicilian Defense', ecoCodes: ['B90', 'B22'] });
    expect(sicilian!.stats.games).toBe(3);
    expect(sicilian!.variations).toEqual([
      { name: 'Najdorf Variation', games: 2 },
      { name: 'Alapin Variation', games: 1 },
    ]);
    expect(ruy!.name).toBe('Ruy Lopez');
  });

  it('свежие партии весят больше в доле дебюта', () => {
    const games = scoreGames(
      [
        makeGame({ playedAt: NOW, moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'] }),
        makeGame({ playedAt: NOW - 360 * DAY, moves: RUY }),
      ],
      ACCOUNTS,
      NOW,
    );
    const [first, second] = groupOpenings(games);
    expect(first!.name).toBe('Italian Game');
    expect(first!.share).toBeCloseTo(0.8);
    expect(second!.share).toBeCloseTo(0.2);
  });

  it('считает ошибки в дебюте по разобранным партиям', () => {
    // 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? — зевок чёрных на 6-м полуходе (фаза дебюта).
    const blunder = () =>
      makeGame({
        moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
        evals: [{ cp: 30 }, { cp: 30 }, { cp: 20 }, { cp: 30 }, { cp: 20 }, { mate: 1 }],
        white: { username: 'villain' },
        black: { username: 'hero' },
      });
    const games = scoreGames([blunder(), blunder(), blunder(), makeGame()], ACCOUNTS, NOW);
    const errorsByName = Object.fromEntries(
      groupOpenings(games).map((o) => [o.name, o.openingErrors]),
    );
    expect(Object.values(errorsByName)).toContainEqual({ analyzedGames: 3, errors: 3, perGame: 1 });
    // Партия без оценок движка не разобрана — вывода об ошибках нет.
    expect(errorsByName['Ruy Lopez']).toEqual({ analyzedGames: 0, errors: 0, perGame: null });
  });
});
