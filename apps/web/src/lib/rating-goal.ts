import type { RatingGoal } from '@chess-prep/db';
import type { PlayerProfile } from '@chess-prep/game-sources';

export interface GoalProgress {
  current: number;
  /** Пройдено от стартового рейтинга (может быть отрицательным). */
  gained: number;
  /** Осталось до цели; 0 — цель достигнута. */
  remaining: number;
  /** Доля пути от старта до цели, 0…1. */
  share: number;
  reached: boolean;
  /** Сколько полных дней прошло с постановки цели. */
  days: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Текущий рейтинг игрока в контроле площадки; undefined — нет рейтинга или профиля. */
export function currentRating(
  profiles: readonly PlayerProfile[],
  platform: RatingGoal['platform'],
  timeClass: RatingGoal['timeClass'],
): number | undefined {
  return profiles
    .find((p) => p.platform === platform)
    ?.ratings.find((r) => r.timeClass === timeClass)?.rating;
}

/** Где игрок на пути от стартового рейтинга к цели. */
export function goalProgress(goal: RatingGoal, current: number, now = Date.now()): GoalProgress {
  const need = goal.target - goal.startRating;
  const gained = current - goal.startRating;
  const reached = current >= goal.target;
  return {
    current,
    gained,
    remaining: Math.max(0, goal.target - current),
    share: reached ? 1 : need > 0 ? Math.min(1, Math.max(0, gained / need)) : 0,
    reached,
    days: Math.max(0, Math.floor((now - goal.createdAt) / DAY_MS)),
  };
}

/** Предлагаемая цель: следующая «круглая» сотня, но не меньше +150 (1289 → 1500). */
export function suggestTarget(current: number): number {
  return Math.ceil((current + 150) / 100) * 100;
}

/** Рейтинг в одном контроле на площадке: в нём можно поставить цель. */
export interface RatingTrack {
  /** «chesscom:rapid». */
  value: string;
  platform: RatingGoal['platform'];
  timeClass: RatingGoal['timeClass'];
  rating: number;
  games: number;
}

/** Все рейтинги игрока, главный первым: больше всего партий, при равенстве — выше рейтинг. */
export function ratingTracks(profiles: readonly PlayerProfile[]): RatingTrack[] {
  return profiles
    .flatMap((p) =>
      p.ratings.map((r) => ({
        value: `${p.platform}:${r.timeClass}`,
        platform: p.platform,
        timeClass: r.timeClass,
        rating: r.rating,
        games: r.games,
      })),
    )
    .sort((a, b) => b.games - a.games || b.rating - a.rating);
}

/** Быстрый выбор цели: три сотни выше текущего рейтинга, первая не ближе +50 (1289 → 1400, 1500, 1600). */
export function targetChoices(current: number): number[] {
  const first = Math.ceil((current + 50) / 100) * 100;
  return [first, first + 100, first + 200];
}
