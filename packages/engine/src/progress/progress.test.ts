import { describe, expect, it } from 'vitest';
import type { Game, MoveEval } from '../game';
import { makeGame, HERO } from '../testing';
import { analyzeProgress } from './progress';

const NOW = Date.UTC(2026, 11, 7);
const DAY = 24 * 60 * 60 * 1000;

// Кони туда-сюда: 40 полуходов, у героя белыми 20 ходов (10 в дебюте, 10 в миттельшпиле).
const SHUFFLE = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
const PLIES = 40;
const moves = Array.from({ length: PLIES }, (_, i) => SHUFFLE[i % 4]!);

/** Партия героя; `blunders` — сколько его ходов в дебюте отдают 5 пешек. */
function game(daysAgo: number, blunders = 0, extra: Partial<Game> = {}): Game {
  const evals: MoveEval[] = moves.map((_, ply) => {
    const heroMove = ply % 2 === 0;
    const slip = heroMove && ply / 2 < blunders;
    // Начальная позиция перед каждым 4-м полуходом: Nf3 — всегда законный лучший ход.
    return slip ? { cp: -500, best: 'g1f3' } : { cp: 20 };
  });
  return makeGame({ playedAt: NOW - daysAgo * DAY, moves, evals, ...extra });
}

const times = (n: number, f: (i: number) => Game) => Array.from({ length: n }, (_, i) => f(i));
const metricOf = (games: Game[], key: string) =>
  analyzeProgress(games, HERO, NOW).sections[0]?.metrics.find((m) => m.key === key);

describe('analyzeProgress', () => {
  it('ошибки на 100 ходов: заметное улучшение на достаточной выборке — «лучше»', () => {
    const games = [...times(12, (i) => game(10 + i, 2)), ...times(12, (i) => game(i / 3))];
    const [section] = analyzeProgress(games, HERO, NOW).sections;
    expect(section).toMatchObject({
      timeClass: 'blitz',
      earlier: { games: 12, analyzedGames: 12 },
      recent: { games: 12, analyzedGames: 12 },
    });
    // Каждая «зевающая» партия: 2 зевка на 20 своих ходов — 10 на 100 ходов.
    expect(metricOf(games, 'blunders')).toMatchObject({ earlier: 10, recent: 0, trend: 'better' });
    expect(metricOf(games, 'opening')).toMatchObject({ earlier: 20, recent: 0, trend: 'better' });
    expect(metricOf(games, 'endgame')).toMatchObject({ earlier: null, recent: null, trend: null });
  });

  it('то же изменение на малой выборке — «без изменений», а не «хуже»', () => {
    // По 8 партий: 1 зевок на 160 ходов против 3 — втрое больше, но может быть случайностью.
    const games = [
      ...times(8, (i) => game(10 + i, i === 0 ? 1 : 0)),
      ...times(8, (i) => game(i / 3, i < 3 ? 1 : 0)),
    ];
    expect(metricOf(games, 'blunders')?.trend).toBe('same');
  });

  it('мало разобранных партий — вывода нет', () => {
    const games = [...times(10, (i) => game(10 + i, 2)), ...times(3, (i) => game(i / 3))];
    const [section] = analyzeProgress(games, HERO, NOW).sections;
    const errorMetrics = section?.metrics.filter(
      (m) => m.key !== 'rating' && m.key !== 'timeTrouble',
    );
    expect(errorMetrics?.every((m) => m.trend === null)).toBe(true);
  });

  it('база — 4 недели до недели: старые партии не считаются', () => {
    const games = [...times(12, (i) => game(40 + i, 2)), ...times(12, (i) => game(i / 3))];
    expect(analyzeProgress(games, HERO, NOW).sections).toEqual([]);
  });

  it('рейтинг: последняя партия до недели → последняя партия недели', () => {
    const rated = (daysAgo: number, rating: number) =>
      game(daysAgo, 0, { white: { username: 'hero', rating } });
    const games = [rated(12, 1250), rated(9, 1270), rated(3, 1280), rated(1, 1301)];
    expect(metricOf(games, 'rating')).toMatchObject({
      earlier: 1270,
      recent: 1301,
      lowerIsBetter: false,
      trend: 'better',
    });
    expect(analyzeProgress(games, HERO, NOW).sections[0]?.ratingPlatform).toBe('lichess');
    const flat = [rated(9, 1270), rated(1, 1280)];
    expect(metricOf(flat, 'rating')?.trend).toBe('same');
  });

  it('цейтноты: доля партий с цейтнотом, со значимой разницей', () => {
    // 180+2: у белых перед третьим ходом 10 секунд — цейтнот (меньше 18).
    const clocks = (t: number) => [180, 180, t, 180, 160];
    const games = [
      ...times(12, (i) => game(10 + i, 0, { clocks: clocks(10) })),
      ...times(12, (i) => game(i / 3, 0, { clocks: clocks(170) })),
    ];
    expect(metricOf(games, 'timeTrouble')).toMatchObject({
      earlier: 1,
      recent: 0,
      trend: 'better',
    });
  });

  it('контроль без партий в одном из периодов не показывается', () => {
    expect(
      analyzeProgress(
        times(10, (i) => game(i / 3)),
        HERO,
        NOW,
      ).sections,
    ).toEqual([]);
  });
});
