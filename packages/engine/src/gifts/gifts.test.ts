import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { giftTask } from '../weekly-plan/gift-task';
import { gameGifts, giftStats, giftTrend, missesGifts } from './gifts';

// hero белыми: 1... e5?? — подарок, 2. Nf3? — упущен; 3... a6?? — подарок, 4. Ba4 — наказан.
const MOVES = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4'];
const EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 300 },
  { cp: 20, best: 'f1c4' },
  { cp: 20 },
  { cp: -300, best: 'b5a4' },
  { cp: 300 },
  { cp: 300 },
];

describe('подарки соперника', () => {
  it('сколько его ошибок наказали следующим ходом', () => {
    const game = makeGame({ moves: MOVES, evals: EVALS });
    expect(gameGifts(game, 'white')).toEqual({ total: 2, punished: 1 });
    // Чёрными: 2. Nf3? удержали ответом 2... Nc6, 3. Bb5?? вернули ответом 3... a6??.
    expect(gameGifts(game, 'black')).toEqual({ total: 2, punished: 1 });
    expect(gameGifts(makeGame(), 'white')).toBeNull();
  });

  it('сумма по разобранным партиям с даты', () => {
    const games = [
      makeGame({ playedAt: 10, moves: MOVES, evals: EVALS }),
      makeGame({ playedAt: 20, moves: MOVES, evals: EVALS }),
      makeGame({ playedAt: 30 }),
    ];
    expect(giftStats(games, HERO)).toEqual({ total: 4, punished: 2, games: 2 });
    expect(giftStats(games, HERO, 15)).toEqual({ total: 2, punished: 1, games: 1 });
  });
});

describe('giftTrend', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const NOW = 100 * DAY;
  // Каждая партия — 2 подарка: в первой версии один наказан, во второй (лучше) — оба.
  const half = (playedAt: number) =>
    makeGame({ id: `h${playedAt}`, playedAt, moves: MOVES, evals: EVALS });
  const kept = EVALS.map((e, i) => (i === 2 ? { cp: 280, best: 'f1c4' } : e));
  const both = (playedAt: number) =>
    makeGame({ id: `b${playedAt}`, playedAt, moves: MOVES, evals: kept });

  it('задача недели: упускаете — есть, со свежими партиями-примерами; наказываете — нет', () => {
    const halves = Array.from({ length: 15 }, (_, i) => half(NOW - i * DAY));
    const task = giftTask(halves, HERO);
    expect(task).toMatchObject({ kind: 'gift', total: 30, punished: 15, games: 15 });
    expect(task?.examples[0]?.playedAt).toBe(NOW);
    expect(task?.examples.length).toBeLessThanOrEqual(5);
    const fine = Array.from({ length: 15 }, (_, i) => both(NOW - i * DAY));
    expect(giftTask(fine, HERO)).toBeNull();
  });

  it('неделя против 4 недель до: лучше, только если не случайно', () => {
    const earlier = Array.from({ length: 15 }, (_, i) => half(NOW - 10 * DAY - i));
    const recent = Array.from({ length: 15 }, (_, i) => both(NOW - DAY - i));
    const t = giftTrend([...earlier, ...recent], HERO, NOW);
    expect(t.recent).toMatchObject({ total: 30, punished: 30 });
    expect(t.earlier).toMatchObject({ total: 30, punished: 15 });
    expect(t.trend).toBe('better');
    // Мало подарков — без вывода.
    expect(giftTrend([half(NOW - DAY), half(NOW - 10 * DAY)], HERO, NOW).trend).toBeNull();
  });
});

describe('missesGifts', () => {
  it('часто упускаете — от 20 подарков и 40% не наказано', () => {
    expect(missesGifts({ total: 19, punished: 0 })).toBe(false);
    expect(missesGifts({ total: 50, punished: 30 })).toBe(true);
    expect(missesGifts({ total: 50, punished: 31 })).toBe(false);
  });
});
