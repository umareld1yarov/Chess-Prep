import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { trainingPositions } from '../training/positions';
import { clockMoves, formatClock, parseTimeControl } from './clock-moves';
import { analyzeTime, TIME_MIN_GAMES } from './time-trouble';

// Кони туда-обратно: 20 полуходов, белые (hero) ходят на чётных полуходах.
const MOVES = Array.from({ length: 5 }, () => ['Nf3', 'Nf6', 'Ng1', 'Ng8']).flat();
// У белых к 6-му ходу остаётся 8 секунд из 60; у чёрных время стоит на месте.
const CLOCKS = [60, 60, 50, 60, 40, 60, 30, 60, 20, 60, 8, 60, 7, 60, 6, 60, 5, 60, 4, 60];
// Зевки белых на полуходах 12 и 16 — оба в цейтноте.
const EVALS: MoveEval[] = MOVES.map((_, ply) =>
  ply === 12 || ply === 16 ? { cp: -500, best: 'b1c3' } : { cp: 0 },
);

const timed = (extra = {}) =>
  makeGame({ timeControl: '60+0', timeClass: 'bullet', moves: MOVES, clocks: CLOCKS, ...extra });

describe('часы', () => {
  it('читает контроль времени', () => {
    expect(parseTimeControl('180+2')).toEqual({ base: 180, increment: 2 });
    expect(parseTimeControl('600')).toEqual({ base: 600, increment: 0 });
    expect(parseTimeControl('1/259200')).toBeNull();
    expect(parseTimeControl('-')).toBeNull();
  });

  it('время перед ходом, потраченное время и цейтнот', () => {
    const moves = clockMoves(timed(), 'white')!;
    expect(moves).toHaveLength(10);
    expect(moves[1]).toMatchObject({ ply: 2, before: 60, spent: 10, inTrouble: false });
    expect(moves[6]).toMatchObject({ ply: 12, before: 8, spent: 1, inTrouble: true });
    expect(clockMoves(makeGame(), 'white')).toBeNull();
  });

  it('форматирует время', () => {
    expect(formatClock(8.7)).toBe('0:08');
    expect(formatClock(90)).toBe('1:30');
  });
});

describe('analyzeTime', () => {
  it('проигрыши по времени — проблема, если их много среди поражений', () => {
    const games = Array.from({ length: TIME_MIN_GAMES }, (_, i) =>
      timed(i < 4 ? { winner: 'black', lostOnTime: 'white' } : {}),
    );
    const [section] = analyzeTime(games, HERO).sections;
    expect(section).toMatchObject({ games: 10, losses: 4, lostOnTime: 4, troubleGames: 10 });
    expect(section!.problems).toContain('flagging');
    expect(section!.examples.filter((e) => e.kind === 'flag')).toHaveLength(4);
  });

  it('ошибки в цейтноте чаще спокойных и медленный дебют', () => {
    const games = Array.from({ length: TIME_MIN_GAMES }, () => timed({ evals: EVALS }));
    const [section] = analyzeTime(games, HERO).sections;
    expect(section!.errors).toEqual({
      calmMoves: 60,
      calmErrors: 0,
      troubleMoves: 40,
      troubleErrors: 20,
    });
    expect(section!.problems).toEqual(['trouble-errors', 'slow-opening']);
    expect(section!.examples[0]).toMatchObject({ kind: 'blunder', san: 'Nf3', clock: 8 });
    expect(section!.opening!.you).toBeCloseTo(56 / 60);
  });

  it('мало партий или нет часов — без выводов', () => {
    const report = analyzeTime([timed({ lostOnTime: 'white', winner: 'black' }), makeGame()], HERO);
    expect(report).toMatchObject({ totalGames: 2, gamesWithClocks: 1 });
    expect(report.sections[0]).toMatchObject({ insufficientData: true, problems: [] });
  });
});

describe('позиции для тренировки', () => {
  it('помнят время на часах и цейтнот', () => {
    // Зевки на полуходах 12 и 16 — одна и та же позиция, остаётся первая по партии.
    const [position, ...rest] = trainingPositions([timed({ evals: EVALS })], HERO);
    expect(rest).toEqual([]);
    expect(position).toMatchObject({ timeTrouble: true, bestSan: 'Nc3', clock: 8 });
  });
});
