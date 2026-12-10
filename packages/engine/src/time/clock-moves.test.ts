import { describe, expect, it } from 'vitest';
import { makeGame } from '../testing';
import { clockMoves, hadTimeTrouble, troubleThreshold } from './clock-moves';

describe('troubleThreshold', () => {
  it('10% стартового времени, но не меньше 10 секунд', () => {
    expect(troubleThreshold({ base: 600, increment: 0 })).toBe(60);
    expect(troubleThreshold({ base: 60, increment: 0 })).toBe(10);
  });
});

describe('clockMoves', () => {
  // 3+2: белые 180 → 175 → 170, чёрные 180 → 150 → 12.
  const game = makeGame({
    timeControl: '180+2',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'],
    clocks: [180, 180, 175, 150, 170, 12],
  });

  it('потраченное время учитывает добавление со второго хода', () => {
    const white = clockMoves(game, 'white');
    expect(white?.map((m) => m.spent)).toEqual([0, 7, 7]);
    const black = clockMoves(game, 'black');
    expect(black?.map((m) => [m.ply, m.before, m.spent])).toEqual([
      [1, 180, 0],
      [3, 180, 32],
      [5, 150, 140],
    ]);
  });

  it('цейтнот — по часам перед ходом', () => {
    const late = makeGame({ timeControl: '180+0', clocks: [180, 180, 30, 17, 15] });
    expect(clockMoves(late, 'white')?.map((m) => m.inTrouble)).toEqual([false, false, false]);
    expect(clockMoves(late, 'black')?.map((m) => m.inTrouble)).toEqual([false, false]);
    const deeper = makeGame({ timeControl: '180+0', clocks: [180, 180, 30, 17, 15, 9, 3] });
    expect(clockMoves(deeper, 'white')?.at(-1)?.inTrouble).toBe(true);
  });
});

describe('hadTimeTrouble', () => {
  it('без часов — null; проигрыш по времени — цейтнот даже без низких часов', () => {
    expect(hadTimeTrouble(makeGame(), 'white')).toBeNull();
    const flagged = makeGame({
      timeControl: '180+0',
      clocks: [180, 180, 120, 100],
      lostOnTime: 'black',
    });
    expect(hadTimeTrouble(flagged, 'black')).toBe(true);
    expect(hadTimeTrouble(flagged, 'white')).toBe(false);
  });
});
