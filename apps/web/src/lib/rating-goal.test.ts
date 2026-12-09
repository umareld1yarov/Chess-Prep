import { describe, expect, it } from 'vitest';
import type { RatingGoal } from '@chess-prep/db';
import type { PlayerProfile } from '@chess-prep/game-sources';
import {
  currentRating,
  goalProgress,
  ratingTracks,
  suggestTarget,
  targetChoices,
} from './rating-goal';

const DAY = 24 * 60 * 60 * 1000;
const GOAL: RatingGoal = {
  platform: 'chesscom',
  timeClass: 'rapid',
  target: 1500,
  startRating: 1300,
  createdAt: 0,
};

describe('цель по рейтингу', () => {
  it('часть пути, остаток и дни', () => {
    expect(goalProgress(GOAL, 1350, 10 * DAY + 5)).toEqual({
      current: 1350,
      gained: 50,
      remaining: 150,
      share: 0.25,
      reached: false,
      days: 10,
    });
  });

  it('рейтинг ниже старта — путь не уходит в минус', () => {
    const p = goalProgress(GOAL, 1270, 0);
    expect(p.gained).toBe(-30);
    expect(p.share).toBe(0);
    expect(p.remaining).toBe(230);
  });

  it('цель достигнута', () => {
    const p = goalProgress(GOAL, 1512, 0);
    expect(p).toMatchObject({ reached: true, share: 1, remaining: 0 });
  });

  it('предлагаемая цель — круглая сотня не меньше +150', () => {
    expect(suggestTarget(1289)).toBe(1500);
    expect(suggestTarget(1350)).toBe(1500);
    expect(suggestTarget(1351)).toBe(1600);
    expect(suggestTarget(998)).toBe(1200);
  });

  it('текущий рейтинг из профиля площадки', () => {
    const profiles: PlayerProfile[] = [
      {
        platform: 'chesscom',
        username: 'Hero',
        url: '',
        ratings: [{ timeClass: 'rapid', rating: 1289, games: 10 }],
      },
    ];
    expect(currentRating(profiles, 'chesscom', 'rapid')).toBe(1289);
    expect(currentRating(profiles, 'chesscom', 'blitz')).toBeUndefined();
    expect(currentRating(profiles, 'lichess', 'rapid')).toBeUndefined();
  });
});

describe('главный контроль', () => {
  it('больше всего партий — первым, среди всех площадок', () => {
    const profiles: PlayerProfile[] = [
      {
        platform: 'chesscom',
        username: 'Hero',
        url: '',
        ratings: [
          { timeClass: 'blitz', rating: 998, games: 74 },
          { timeClass: 'rapid', rating: 1289, games: 439 },
        ],
      },
      {
        platform: 'lichess',
        username: 'Hero',
        url: '',
        ratings: [{ timeClass: 'blitz', rating: 1500, games: 74 }],
      },
    ];
    expect(ratingTracks(profiles).map((t) => t.value)).toEqual([
      'chesscom:rapid',
      'lichess:blitz',
      'chesscom:blitz',
    ]);
    expect(ratingTracks([])).toEqual([]);
  });
});

describe('быстрый выбор цели', () => {
  it('три сотни выше, первая не ближе +50', () => {
    expect(targetChoices(1289)).toEqual([1400, 1500, 1600]);
    expect(targetChoices(1260)).toEqual([1400, 1500, 1600]);
    expect(targetChoices(1240)).toEqual([1300, 1400, 1500]);
  });
});
