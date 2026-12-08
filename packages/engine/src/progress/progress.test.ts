import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { makeGame, HERO } from '../testing';
import { analyzeProgress } from './progress';

const NOW = Date.UTC(2026, 11, 7);
const DAY = 24 * 60 * 60 * 1000;

// Герой чёрными зевает мат: 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7#.
const BLUNDER_EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 30 },
  { cp: 20 },
  { cp: 30 },
  { cp: 20 },
  { mate: 1, best: 'd8e7' },
];
const blundered = (daysAgo: number) =>
  makeGame({
    playedAt: NOW - daysAgo * DAY,
    moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
    evals: BLUNDER_EVALS,
    white: { username: 'villain' },
    black: { username: 'hero' },
    winner: 'white',
  });
// Герой белыми, без ошибок, выигрывает.
const clean = (daysAgo: number) =>
  makeGame({
    playedAt: NOW - daysAgo * DAY,
    evals: [{ cp: 20 }, { cp: 25 }, { cp: 20 }, { cp: 25 }, { cp: 20 }],
  });

const times = (n: number, f: (i: number) => ReturnType<typeof makeGame>) =>
  Array.from({ length: n }, (_, i) => f(i));

describe('analyzeProgress', () => {
  it('сравнивает неделю с тем, что было раньше', () => {
    const games = [...times(10, (i) => blundered(10 + i)), ...times(10, (i) => clean(i / 2))];
    const [section] = analyzeProgress(games, HERO, NOW).sections;
    expect(section).toMatchObject({
      timeClass: 'blitz',
      earlier: { games: 10, analyzedGames: 10 },
      recent: { games: 10, analyzedGames: 10 },
    });
    const by = Object.fromEntries(section!.metrics.map((m) => [m.key, m]));
    expect(by.blunders).toMatchObject({ earlier: 1, recent: 0, trend: 'better' });
    expect(by.score).toMatchObject({ earlier: 0, recent: 1, trend: 'better' });
    expect(by.opening?.trend).toBe('better');
    // В эндшпиль партии не доходили — сравнивать нечего.
    expect(by.endgame).toMatchObject({ earlier: null, recent: null, trend: null });
  });

  it('ухудшение и «без изменений»', () => {
    const worse = [...times(10, (i) => clean(10 + i)), ...times(10, (i) => blundered(i / 2))];
    const same = [...times(10, (i) => clean(10 + i)), ...times(10, (i) => clean(i / 2))];
    const blunders = (g: ReturnType<typeof makeGame>[]) =>
      analyzeProgress(g, HERO, NOW).sections[0]?.metrics.find((m) => m.key === 'blunders');
    expect(blunders(worse)?.trend).toBe('worse');
    expect(blunders(same)?.trend).toBe('same');
  });

  it('мало партий в периоде — вывода нет', () => {
    const games = [...times(10, (i) => blundered(10 + i)), ...times(3, (i) => clean(i / 2))];
    const [section] = analyzeProgress(games, HERO, NOW).sections;
    expect(section?.metrics.every((m) => m.trend === null)).toBe(true);
  });

  it('цейтноты: доля партий с цейтнотом было → стало', () => {
    // 180+2: у белых перед третьим ходом 10 секунд — цейтнот (меньше 18).
    const rushed = (daysAgo: number) =>
      makeGame({ ...clean(daysAgo), clocks: [180, 180, 10, 180, 5] });
    const calm = (daysAgo: number) =>
      makeGame({ ...clean(daysAgo), clocks: [180, 180, 170, 180, 160] });
    const games = [...times(10, (i) => rushed(10 + i)), ...times(10, (i) => calm(i / 2))];
    const metric = analyzeProgress(games, HERO, NOW).sections[0]?.metrics.find(
      (m) => m.key === 'timeTrouble',
    );
    expect(metric).toMatchObject({ earlier: 1, recent: 0, trend: 'better' });
  });

  it('контроль без партий в одном из периодов не показывается', () => {
    const games = times(10, (i) => clean(i / 2));
    expect(analyzeProgress(games, HERO, NOW).sections).toEqual([]);
  });
});
