import { describe, expect, it } from 'vitest';
import type { LoadedReport } from './load-report';
import { meTiles, type Tile, type TileKey } from './me-tiles';

const NOW = Date.UTC(2026, 11, 10);
const DAY = 24 * 60 * 60 * 1000;

const opening = (name: string, games: number, wins: number) => ({
  name,
  stats: { games, wins, draws: 0, losses: games - wins },
});

/** Пустой отчёт: партий нет, разбора нет. Поля, которые плитки не читают, не заполняем. */
function report(over: Record<string, unknown> = {}): LoadedReport {
  return {
    progress: { sections: [] },
    weekly: { timeClass: null, weeks: [] },
    mistakes: { sections: [] },
    time: { sections: [] },
    mainTimeClass: null,
    tilt: { insufficientData: true },
    report: { sections: [] },
    missedWins: { insufficientData: true, winningGames: 0, missed: [] },
    brilliant: { played: [], missed: [] },
    games: [],
    ...over,
  } as unknown as LoadedReport;
}

const tile = (tiles: Tile[], key: TileKey) => tiles.find((t) => t.key === key);

describe('meTiles', () => {
  it('без данных — десять плиток без цифр, кроме счётчиков', () => {
    const tiles = meTiles(report(), NOW);
    expect(tiles).toHaveLength(10);
    expect(tile(tiles, 'progress')?.value).toBeNull();
    expect(tile(tiles, 'mistakes')?.value).toBeNull();
    expect(tile(tiles, 'tilt')?.value).toBeNull();
    expect(tile(tiles, 'openings')?.value).toBeNull();
    expect(tile(tiles, 'week')?.value).toBe('0');
    expect(tile(tiles, 'brilliant')?.value).toBe('0');
  });

  it('тильт: очки после поражения хуже обычных — красным', () => {
    const t = tile(
      meTiles(
        report({
          tilt: { insufficientData: false, tilts: true, afterLoss: { score: 0.3 }, baseline: 0.52 },
        }),
        NOW,
      ),
      'tilt',
    );
    expect(t).toMatchObject({ value: '30%', tone: 'bad' });
    expect(t?.note).toContain('обычно 52%');
  });

  it('дебюты: показывает самый провальный, если он заметно хуже обычного', () => {
    const tiles = meTiles(
      report({
        report: {
          sections: [
            { openings: [opening('Italian Game', 10, 7), opening('French Defense', 10, 2)] },
          ],
        },
      }),
      NOW,
    );
    expect(tile(tiles, 'openings')).toMatchObject({ value: '20%', tone: 'bad' });
  });

  it('итоги недели считают партии только за 7 дней', () => {
    const games = [
      { playedAt: NOW - DAY },
      { playedAt: NOW - 3 * DAY },
      { playedAt: NOW - 9 * DAY },
    ];
    expect(tile(meTiles(report({ games }), NOW), 'week')?.value).toBe('2');
  });
});
