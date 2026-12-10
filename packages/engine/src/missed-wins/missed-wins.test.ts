import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { analyzeMissedWins, isWinning } from './missed-wins';

// Ходы по умолчанию: 1. e4 e5 2. Nf3 Nc6 3. Bb5 — hero играет белыми (полуходы 0, 2, 4).
const SLIPPED: MoveEval[] = [{ cp: 30 }, { cp: 350 }, { cp: 400 }, { cp: 380 }, { cp: -50 }];
const STEADY: MoveEval[] = [{ cp: 30 }, { cp: 350 }, { cp: 400 }, { cp: 380 }, { cp: 420 }];

describe('isWinning', () => {
  it('+3 и мат в свою пользу — выигрыш, у соперника — нет', () => {
    expect(isWinning({ cp: 300 }, 'white')).toBe(true);
    expect(isWinning({ cp: 299 }, 'white')).toBe(false);
    expect(isWinning({ cp: -350 }, 'black')).toBe(true);
    expect(isWinning({ mate: -2 }, 'black')).toBe(true);
    expect(isWinning({ mate: 2 }, 'black')).toBe(false);
  });
});

describe('analyzeMissedWins', () => {
  it('выигрыш на доске и ничья — упущенная победа с ходом, где перевес ушёл', () => {
    const report = analyzeMissedWins([makeGame({ evals: SLIPPED, winner: 'draw' })], HERO);
    expect(report).toMatchObject({
      analyzedGames: 1,
      winningGames: 1,
      converted: 0,
      pointsLost: 0.5,
    });
    expect(report.missed).toMatchObject([
      { result: 'draw', lostOnTime: false, peak: { cp: 400 }, peakMoveNumber: 2 },
    ]);
    expect(report.missed[0]?.turning).toMatchObject({ san: 'Bb5', ply: 4 });
  });

  it('перевес ушёл, вернулся и ушёл снова — показываем ход после лучшего момента', () => {
    // Bb5 (полуход 4) отдал +3,8, соперник вернул больше (+7 после 4… Nf6), O-O (8) упустил снова.
    const evals: MoveEval[] = [
      { cp: 30 },
      { cp: 350 },
      { cp: 400 },
      { cp: 380 },
      { cp: -50 },
      { cp: 600 },
      { cp: 650 },
      { cp: 700 },
      { cp: 250 },
    ];
    const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O'];
    const [missed] = analyzeMissedWins([makeGame({ moves, evals, winner: 'draw' })], HERO).missed;
    expect(missed).toMatchObject({ peak: { cp: 700 }, peakMoveNumber: 4 });
    expect(missed?.turning).toMatchObject({ san: 'O-O', ply: 8 });
  });

  it('довёл до победы — не упущена', () => {
    const report = analyzeMissedWins([makeGame({ evals: SLIPPED, winner: 'white' })], HERO);
    expect(report).toMatchObject({ winningGames: 1, converted: 1, missed: [], pointsLost: 0 });
  });

  it('проигрыш по времени в выигранной позиции — тоже упущенная победа', () => {
    const game = makeGame({ evals: STEADY, winner: 'black', lostOnTime: 'white' });
    const [missed] = analyzeMissedWins([game], HERO).missed;
    expect(missed).toMatchObject({ result: 'loss', lostOnTime: true, turning: null });
  });

  it('без выигрыша на доске и без оценок — не считается; мало партий — нет вывода', () => {
    const quiet = makeGame({ evals: SLIPPED.map(() => ({ cp: 20 })), winner: 'black' });
    const report = analyzeMissedWins([quiet, makeGame()], HERO);
    expect(report).toMatchObject({ analyzedGames: 1, winningGames: 0, insufficientData: true });
    const three = [1, 2, 3].map(() => makeGame({ evals: STEADY }));
    expect(analyzeMissedWins(three, HERO).insufficientData).toBe(false);
  });
});
