import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { weekGames, weekTraining } from './week-summary';

const NOW = Date.UTC(2026, 11, 10);
const DAY = 24 * 60 * 60 * 1000;

// hero белыми: 3. Bb5?? — зевок (потеря шансов ~1), 2. Nf3 — ошибка поменьше.
const MOVES = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4'];
const EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 30 },
  { cp: -120, best: 'f1c4' },
  { cp: -120 },
  { cp: -600, best: 'b5a4' },
  { cp: -600 },
  { cp: -600 },
];

describe('weekGames', () => {
  it('только партии последних 7 дней: счёт, ошибки, самые дорогие', () => {
    const games = [
      makeGame({ playedAt: NOW - DAY, moves: MOVES, evals: EVALS, winner: 'black' }),
      makeGame({ playedAt: NOW - 2 * DAY, winner: 'white', timeClass: 'rapid' }),
      makeGame({ playedAt: NOW - 3 * DAY, winner: 'draw' }),
      makeGame({ playedAt: NOW - 9 * DAY, moves: MOVES, evals: EVALS }),
    ];
    const week = weekGames(games, HERO, NOW);
    expect(week).toMatchObject({
      games: 3,
      wins: 1,
      draws: 1,
      losses: 1,
      analyzed: 1,
      moves: 4,
      mainTimeClass: 'blitz',
    });
    expect(week.blunders + week.mistakes).toBeGreaterThanOrEqual(1);
    expect(week.costliest[0]).toMatchObject({ opponent: 'villain', mistake: { san: 'Bb5' } });
    expect(week.costliest.every((c) => c.playedAt >= week.from)).toBe(true);
  });

  it('шум движка (лучший ход = сыгранный) в самые дорогие не попадает', () => {
    const noisy = EVALS.map((e, i) => (i === 2 ? { ...e, best: 'g1f3' } : e));
    const week = weekGames(
      [makeGame({ playedAt: NOW - DAY, moves: MOVES, evals: noisy })],
      HERO,
      NOW,
    );
    const clean = weekGames(
      [makeGame({ playedAt: NOW - DAY, moves: MOVES, evals: EVALS })],
      HERO,
      NOW,
    );
    expect(clean.costliest.map((c) => c.mistake.san)).toContain('Nf3');
    expect(week.costliest.map((c) => c.mistake.san)).not.toContain('Nf3');
  });

  it('нет партий — пусто', () => {
    expect(weekGames([], HERO, NOW)).toMatchObject({
      games: 0,
      costliest: [],
      mainTimeClass: null,
    });
  });
});

describe('weekTraining', () => {
  it('7 дней по местной дате: в какие занимался, попытки и решённые', () => {
    const attempts = [
      { day: '2026-12-10', correct: true, themes: [] },
      { day: '2026-12-10', correct: false, themes: [] },
      { day: '2026-12-06', correct: true, themes: [] },
      { day: '2026-12-01', correct: true, themes: [] },
    ];
    const week = weekTraining(attempts, '2026-12-10');
    expect(week.days.map((d) => d.day)).toEqual([
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ]);
    expect(week.days.filter((d) => d.trained).map((d) => d.day)).toEqual([
      '2026-12-06',
      '2026-12-10',
    ]);
    expect(week).toMatchObject({ attempts: 3, solved: 2 });
  });
});

describe('weekGames: самые дорогие без повторов', () => {
  it('тот же упущенный ход два хода подряд — одна ошибка недели', () => {
    // Мат Легаля: 5. Nxe5! был и после h3, и после a3.
    const moves = ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'h3', 'a6', 'a3'];
    const quiet: MoveEval[] = [30, 30, 30, 40, 40, 50, 50].map((cp) => ({ cp }));
    const evals: MoveEval[] = [
      ...quiet,
      { mate: 3 },
      { cp: 0, best: 'f3e5' },
      { mate: 3 },
      { cp: 0, best: 'f3e5' },
    ];
    const week = weekGames([makeGame({ playedAt: NOW - DAY, moves, evals })], HERO, NOW);
    expect(week.blunders).toBe(2);
    expect(week.costliest.map((c) => c.mistake.ply)).toEqual([8]);
  });
});
