import { describe, expect, it } from 'vitest';
import { analyzeBrilliant } from './brilliant/brilliant';
import type { Game } from './game';
import { giftStats, giftTrend, missesGifts } from './gifts/gifts';
import { lastGameReview } from './last-game/last-game';
import { recentGames } from './last-game/recent';
import { analyzeMissedWins } from './missed-wins/missed-wins';
import { analyzeMistakes } from './mistakes/report';
import { analyzeProgress } from './progress/progress';
import { weeklyProgress } from './progress/weekly';
import { analyzeRepertoire } from './repertoire';
import { HERO, makeGame, NOW } from './testing';
import { analyzeTilt } from './tilt';
import { analyzeFastErrors } from './time/fast-errors';
import { analyzeTime } from './time/time-trouble';
import { buildDailySession, habitGroup } from './training/daily';
import { trainingEffects } from './training/effect';
import { trainingPositions } from './training/positions';
import { buildSession } from './training/spaced-repetition';
import { streakDays, todayProgress } from './training/streak';
import { weekGames, weekTraining } from './week/week-summary';
import { giftTask } from './weekly-plan/gift-task';
import { buildWeeklyPlan } from './weekly-plan/plan';

const HOUR = 3_600_000;

/**
 * Всё, что считает «Моя игра», «Тренировка» и «Итоги недели», на данных нового игрока:
 * ничего не падает и ничего не выдумывается из пустоты.
 */
function everything(games: readonly Game[]) {
  const mistakes = analyzeMistakes(games, HERO, NOW);
  const repertoire = analyzeRepertoire(games, HERO, { now: NOW });
  const tilt = analyzeTilt(games, HERO, NOW);
  const time = analyzeTime(games, HERO);
  const progress = analyzeProgress(games, HERO, NOW);
  const positions = trainingPositions(games, HERO);
  const gifts = giftStats(games, HERO);
  return {
    mistakes,
    plan: buildWeeklyPlan(mistakes, repertoire, tilt, time, giftTask(games, HERO)),
    progress,
    weekly: weeklyProgress(games, HERO, 'blitz', NOW),
    brilliant: analyzeBrilliant(games, HERO),
    missedWins: analyzeMissedWins(games, HERO),
    fast: analyzeFastErrors(games, HERO),
    last: lastGameReview(games, HERO),
    recent: recentGames(games, HERO),
    positions,
    session: buildSession(positions, new Map(), NOW),
    daily: buildDailySession(positions, new Map(), NOW, habitGroup(mistakes), {
      gifts: missesGifts(gifts),
    }),
    effects: trainingEffects([], progress.sections[0]),
    trend: giftTrend(games, HERO, NOW),
    week: weekGames(games, HERO, NOW),
    training: weekTraining([], '2026-01-01'),
  };
}

describe('новый игрок', () => {
  it('нет партий — пустые отчёты без выводов', () => {
    const r = everything([]);
    expect(r.plan.tasks).toEqual([]);
    expect(r.positions).toEqual([]);
    expect(r.session.total).toBe(0);
    expect(r.daily.items).toEqual([]);
    expect(r.last).toBeNull();
    expect(r.recent).toEqual([]);
    expect(r.effects).toEqual([]);
    expect(r.trend.trend).toBeNull();
    expect(r.week.games).toBe(0);
    expect(r.training.days.some((d) => d.trained)).toBe(false);
    expect(r.brilliant.played).toEqual([]);
    expect(r.missedWins.missed).toEqual([]);
    expect(r.fast).toEqual([]);
  });

  it('первые партии, ещё не разобранные движком: тренировать нечего, советов нет', () => {
    const games = [1, 5, 30].map((h) => makeGame({ playedAt: NOW - h * HOUR }));
    const r = everything(games);
    expect(r.mistakes.analyzedGames).toBe(0);
    expect(r.positions).toEqual([]);
    expect(r.daily.items).toEqual([]);
    expect(r.plan.tasks.filter((t) => t.kind !== 'daily')).toEqual([]);
    expect(r.last?.analyzed).toBe(false);
    expect(r.recent).toHaveLength(3);
    expect(r.week.games).toBe(3);
    // Первая неделя: сравнивать не с чем — ни «лучше», ни «хуже».
    expect(r.progress.sections.every((s) => s.metrics.every((m) => m.trend === null))).toBe(true);
    expect(r.trend.trend).toBeNull();
    expect(r.weekly.every((w) => w.games <= 3)).toBe(true);
  });

  it('испорченная партия (недопустимый ход, пустые ходы) не ломает отчёты', () => {
    const games = [
      makeGame({ playedAt: NOW - HOUR, moves: ['e4', 'Ke7', 'Qh5', 'zz9'] }),
      makeGame({ playedAt: NOW - 2 * HOUR, moves: [] }),
    ];
    expect(() => everything(games)).not.toThrow();
  });

  it('серия и норма дня без истории попыток', () => {
    expect(streakDays([], '2026-01-01')).toBe(0);
    expect(todayProgress([], '2026-01-01', 0)).toEqual({ attempts: 0, solved: 0, done: false });
  });
});
