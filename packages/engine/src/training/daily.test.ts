import { describe, expect, it } from 'vitest';
import type { MistakeMotif } from '../mistakes/motif';
import type { TrainingPosition } from './positions';
import { buildDailySession, DAILY_SIZE, MAX_SUBTLE, recentPositions } from './daily';
import { isClearPosition } from './difficulty';
import type { CardState } from './spaced-repetition';
import {
  addDays,
  daysBetween,
  streakDays,
  todayProgress,
  trainingDays,
  weakestTheme,
} from './streak';

const NOW = Date.UTC(2026, 11, 10, 12);
const DAY = 24 * 60 * 60 * 1000;

let n = 0;
function pos(over: Partial<TrainingPosition> & { motifType?: MistakeMotif['type'] } = {}) {
  n += 1;
  const { motifType = 'other', ...rest } = over;
  return {
    id: `lichess:g${n}:10`,
    fen: '8/8/8/8/8/8/8/8 w - - 0 1',
    color: 'white',
    moveNumber: 6,
    playedSan: 'e4',
    bestSan: 'dxe5',
    bestUci: 'd2d4',
    line: ['d4'],
    kind: 'mistake',
    phase: 'middlegame',
    loss: 0.3,
    url: '',
    playedAt: NOW - 30 * DAY,
    timeClass: 'rapid',
    clock: null,
    timeTrouble: false,
    opening: null,
    motif: { type: motifType },
    winning: false,
    sacrifice: false,
    ...rest,
  } as TrainingPosition;
}

const card = (dueAt: number, intervalDays = 1): CardState => ({
  reps: 1,
  intervalDays,
  dueAt,
  lapses: 0,
});

describe('buildDailySession', () => {
  it('повторы, привычка, проверка, свежие партии, затем новые — без «ещё рано»', () => {
    const review = pos();
    const later = pos();
    const habit = pos({ motifType: 'hanging', loss: 0.5 });
    const check = pos({ threat: { san: 'Qxf7', uci: 'd8f7' } as never });
    const recent = pos({ playedAt: NOW - DAY });
    const fresh = pos({ loss: 0.9 });
    const cards = new Map([
      [review.id, card(NOW - DAY)],
      [later.id, card(NOW + DAY)],
    ]);
    const s = buildDailySession(
      [review, later, habit, check, recent, fresh],
      cards,
      NOW,
      'hanging',
    );
    expect(s.items.map((p) => p.id)).toEqual([review.id, habit.id, check.id, recent.id, fresh.id]);
    expect(s.reasons).toEqual(['review', 'habit', 'check', 'recent', 'fresh']);
    expect(s.steps).toEqual([null, null, 'check', null, null]);
    expect(s.counts).toMatchObject({ review: 1, habit: 1, check: 1, recent: 1, fresh: 1 });
  });

  it('подарки соперника — только если их часто упускаете, две позиции после привычки', () => {
    const gifts = [0.3, 0.8, 0.5].map((loss) => pos({ loss, gift: { san: 'Nxd5' } }));
    const plain = pos({ loss: 0.9 });
    const without = buildDailySession([plain, ...gifts], new Map(), NOW, null);
    expect(without.counts.gift).toBe(0);
    const s = buildDailySession([plain, ...gifts], new Map(), NOW, null, { gifts: true });
    // Самые дорогие подарки первыми, остальное — как обычно.
    expect(s.items.slice(0, 2).map((p) => p.loss)).toEqual([0.8, 0.5]);
    expect(s.reasons).toEqual(['gift', 'gift', 'fresh', 'fresh']);
    expect(s.counts.gift).toBe(2);
  });

  it('не больше DAILY_SIZE позиций, недобор — повторами сверх квоты', () => {
    const many = Array.from({ length: 30 }, () => pos());
    expect(buildDailySession(many, new Map(), NOW, null).items).toHaveLength(DAILY_SIZE);
    const dues = Array.from({ length: 8 }, () => pos());
    const cards = new Map(dues.map((p, i) => [p.id, card(NOW - i * DAY)]));
    const s = buildDailySession(dues, cards, NOW, null);
    expect(s.counts.review).toBe(8);
  });
});

describe('streak', () => {
  it('дни подряд до сегодня или до вчера', () => {
    const today = '2026-12-10';
    expect(streakDays(['2026-12-08', '2026-12-09', '2026-12-10'], today)).toBe(3);
    expect(streakDays(['2026-12-08', '2026-12-09'], today)).toBe(2);
    expect(streakDays(['2026-12-07', '2026-12-09'], today)).toBe(1);
    expect(streakDays(['2026-12-01'], today)).toBe(0);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-01', '2026-12-10')).toBe(9);
  });

  it('итоги по дням и самая проблемная тема', () => {
    const attempts = [
      { day: '2026-12-10', correct: true, themes: ['hanging'] },
      { day: '2026-12-10', correct: false, themes: ['hanging', 'blunders'] },
      { day: '2026-12-09', correct: false, themes: ['tactics'] },
      { day: '2026-12-09', correct: false, themes: ['tactics'] },
    ];
    expect(trainingDays(attempts)).toEqual([
      { day: '2026-12-09', solved: 0, total: 2 },
      { day: '2026-12-10', solved: 1, total: 2 },
    ]);
    expect(weakestTheme(attempts, ['hanging', 'tactics'])).toBe('tactics');
    expect(weakestTheme(attempts.slice(0, 1), ['hanging'])).toBeNull();
  });
});

describe('todayProgress', () => {
  it('норма дня — попытки сегодня; вчерашние не считаются', () => {
    const a = (day: string, correct: boolean) => ({ day, correct, themes: [] });
    const attempts = [
      ...Array.from({ length: 11 }, (_, i) => a('2026-12-10', i % 3 !== 0)),
      a('2026-12-09', true),
    ];
    expect(todayProgress(attempts, '2026-12-10', DAILY_SIZE)).toEqual({
      attempts: 11,
      solved: 7,
      done: false,
    });
    const more = [...attempts, a('2026-12-10', true)];
    expect(todayProgress(more, '2026-12-10', DAILY_SIZE).done).toBe(true);
  });
});

describe('recentPositions', () => {
  it('ошибки недели: по партиям от свежих, внутри партии — по ходу', () => {
    const old = pos({ playedAt: NOW - 10 * DAY });
    const a2 = pos({ playedAt: NOW - DAY, moveNumber: 20 });
    const a1 = pos({ playedAt: NOW - DAY, moveNumber: 8 });
    const b = pos({ playedAt: NOW - 2 * DAY });
    expect(recentPositions([old, b, a2, a1], NOW).map((p) => p.id)).toEqual([a1.id, a2.id, b.id]);
    // Не больше max — самые дорогие.
    const cheap = pos({ playedAt: NOW - DAY, loss: 0.1 });
    expect(recentPositions([cheap, b, a1], NOW, 7, 2).map((p) => p.id)).toEqual([a1.id, b.id]);
  });
});

describe('тонкие позиции', () => {
  it('явная — мат, шах, взятие, превращение или упущенный удар; тонкая — тихий ход', () => {
    expect(isClearPosition(pos({ bestSan: 'Qh7#' }))).toBe(true);
    expect(isClearPosition(pos({ bestSan: 'Bb5+' }))).toBe(true);
    expect(isClearPosition(pos({ bestSan: 'e8=Q' }))).toBe(true);
    expect(isClearPosition(pos({ bestSan: 'Nd5', motifType: 'missed-fork' }))).toBe(true);
    expect(isClearPosition(pos({ bestSan: 'Rd1' }))).toBe(false);
    expect(isClearPosition(pos({ bestSan: 'h3', motifType: 'hanging' }))).toBe(false);
  });

  it('в тренировке на сегодня тонких не больше MAX_SUBTLE, даже если они дороже', () => {
    const subtle = Array.from({ length: 10 }, () => pos({ bestSan: 'Rd1', loss: 0.9 }));
    const clear = Array.from({ length: 10 }, () => pos({ loss: 0.2 }));
    const s = buildDailySession([...subtle, ...clear], new Map(), NOW, null);
    expect(s.items).toHaveLength(DAILY_SIZE);
    expect(s.items.filter((p) => !isClearPosition(p))).toHaveLength(MAX_SUBTLE);
  });

  it('явных не хватает — добираем тонкими, а не укорачиваем тренировку', () => {
    const subtle = Array.from({ length: 10 }, () => pos({ bestSan: 'Rd1' }));
    const clear = Array.from({ length: 2 }, () => pos());
    expect(buildDailySession([...subtle, ...clear], new Map(), NOW, null).items).toHaveLength(
      DAILY_SIZE,
    );
  });
});

describe('привычка в дебюте в тренировке на сегодня', () => {
  it('одна в день, даже тихая, и не попадает в ошибки недели', () => {
    const habit = { family: 'Italian Game', times: 6, analyzed: 6 };
    const habits = [
      pos({ habit, bestSan: '', loss: 0.06 }),
      pos({ habit, bestSan: '', loss: 0.06 }),
    ];
    const others = Array.from({ length: 20 }, () => pos({ playedAt: NOW - DAY }));
    const s = buildDailySession([...others, ...habits], new Map(), NOW, null);
    expect(s.counts.opening).toBe(1);
    expect(s.items.filter((p) => p.habit)).toHaveLength(1);
    expect(recentPositions([...habits, ...others], NOW).some((p) => p.habit)).toBe(false);
  });
});

describe('buildDailySession: та же мысль дважды', () => {
  it('соседние ходы одной партии с тем же лучшим ходом — одна позиция в сессии', () => {
    const a = pos({ id: 'lichess:same:20', loss: 0.9 });
    const b = pos({ id: 'lichess:same:22', loss: 0.8 });
    const other = pos({ id: 'lichess:same:24', loss: 0.7, bestSan: 'Nf3' });
    const session = buildDailySession([a, b, other], new Map(), NOW, null);
    expect(session.items.map((p) => p.id)).toEqual(['lichess:same:20', 'lichess:same:24']);
  });

  it('в «ошибках недели» тоже один раз', () => {
    const fresh = { playedAt: NOW - DAY };
    const a = pos({ ...fresh, id: 'lichess:w:20', loss: 0.8 });
    const b = pos({ ...fresh, id: 'lichess:w:22', loss: 0.9 });
    expect(recentPositions([a, b], NOW).map((p) => p.id)).toEqual(['lichess:w:22']);
  });
});
