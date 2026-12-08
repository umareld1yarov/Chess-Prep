import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { makeGame, NOW } from '../testing';
import { findMistakes } from './find-mistakes';
import { chanceLoss, judge, winningChances } from './judgement';
import { phaseOf } from './phase';
import { analyzeMistakes, MISTAKES_MIN_GAMES } from './report';

// 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7# — после мата оценки нет.
const MOVES = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'];
const EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 30 },
  { cp: 20 },
  { cp: 30 },
  { cp: 20 },
  { mate: 1, best: 'd8e7' },
];
const mated = (id?: string) =>
  makeGame({
    ...(id && { id }),
    moves: MOVES,
    evals: EVALS,
    white: { username: 'villain' },
    black: { username: 'hero' },
  });

describe('judgement', () => {
  it('шансы симметричны и ограничены', () => {
    expect(winningChances({ cp: 0 })).toBe(0);
    expect(winningChances({ cp: 300 })).toBeCloseTo(-winningChances({ cp: -300 }));
    expect(winningChances({ mate: 3 })).toBe(1);
    expect(winningChances({ mate: -2 })).toBe(-1);
    expect(winningChances({ cp: 5000 })).toBeLessThan(1);
  });

  it('потеря считается для того, кто ходил', () => {
    expect(chanceLoss({ cp: 0 }, { cp: -300 }, 'white')).toBeGreaterThan(0.3);
    expect(chanceLoss({ cp: 0 }, { cp: -300 }, 'black')).toBe(0);
    expect(judge(0.35)).toBe('blunder');
    expect(judge(0.25)).toBe('mistake');
    expect(judge(0.12)).toBe('inaccuracy');
    expect(judge(0.05)).toBeNull();
  });

  it('фаза: эндшпиль по числу фигур, дебют по номеру хода', () => {
    expect(phaseOf('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 0)).toBe('opening');
    expect(phaseOf('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 30)).toBe(
      'middlegame',
    );
    expect(phaseOf('8/5k2/8/3r4/8/2B5/5K2/8 w - - 0 50', 10)).toBe('endgame');
  });
});

describe('findMistakes', () => {
  it('разбирает партию один раз на цвет: отчёты получают тот же результат', () => {
    const game = mated('same');
    const black = findMistakes(game, 'black');
    expect(findMistakes(game, 'black')).toBe(black);
    expect(findMistakes(game, 'white')).not.toBe(black);
    // Другой объект партии с теми же ходами — свой разбор.
    const copy = mated('same');
    expect(findMistakes(copy, 'black')).not.toBe(black);
    expect(findMistakes(copy, 'black')).toEqual(black);
  });

  it('находит зевок с позицией и лучшим ходом', () => {
    const result = findMistakes(mated(), 'black');
    expect(result?.mistakes).toHaveLength(1);
    expect(result?.mistakes[0]).toMatchObject({
      ply: 5,
      moveNumber: 3,
      color: 'black',
      san: 'Nf6',
      kind: 'blunder',
      phase: 'opening',
      bestSan: 'Qe7',
      fenBefore: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    });
    expect(result?.movesByPhase).toEqual({ opening: 3, middlegame: 0, endgame: 0 });
  });

  it('у победителя ошибок нет; без оценок — null', () => {
    expect(findMistakes(mated(), 'white')?.mistakes).toEqual([]);
    expect(findMistakes(makeGame(), 'white')).toBeNull();
  });

  it('мат — не зевок, даже если после него Lichess дал пустую оценку (0,00)', () => {
    const game = makeGame({ moves: MOVES, evals: [...EVALS, { cp: 0 }] });
    expect(findMistakes(game, 'white')?.mistakes).toEqual([]);
  });
});

describe('analyzeMistakes', () => {
  const hero = [{ platform: 'lichess' as const, username: 'hero' }];

  it('сводит ошибки по контролю и считает разобранные партии', () => {
    const games = [
      ...Array.from({ length: MISTAKES_MIN_GAMES }, (_, i) => mated(`m${i}`)),
      makeGame({ black: { username: 'hero' }, white: { username: 'villain' } }),
    ];
    const report = analyzeMistakes(games, hero, NOW);
    expect(report.totalGames).toBe(MISTAKES_MIN_GAMES + 1);
    expect(report.analyzedGames).toBe(MISTAKES_MIN_GAMES);
    const [section] = report.sections;
    expect(section).toMatchObject({ timeClass: 'blitz', insufficientData: false });
    expect(section?.perGame.blunder).toBe(1);
    expect(section?.worst).toHaveLength(6);
    // В дебюте всего 30 ходов — слишком мало, чтобы назвать фазу слабой.
    expect(section?.weakPhase).toBeNull();
  });

  it('мало партий — недостаточно данных', () => {
    const report = analyzeMistakes([mated()], hero, NOW);
    expect(report.sections[0]?.insufficientData).toBe(true);
  });
});
