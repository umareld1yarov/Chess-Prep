import { describe, expect, it } from 'vitest';
import { analyzeRepertoire, MIN_SAMPLE } from './repertoire';
import { HERO, makeGame, NOW } from './testing';

describe('analyzeRepertoire', () => {
  const games = [
    ...Array.from({ length: MIN_SAMPLE }, () => makeGame()),
    makeGame({ white: { username: 'villain' }, black: { username: 'hero' }, moves: ['d4', 'Nf6'] }),
    makeGame({ timeClass: 'rapid' }),
    makeGame({ white: { username: 'a' }, black: { username: 'b' } }),
  ];
  const report = analyzeRepertoire(games, HERO, { now: NOW });

  it('разделяет партии по цвету и контролю времени', () => {
    expect(report.sections.map((s) => [s.timeClass, s.color, s.games])).toEqual([
      ['blitz', 'white', MIN_SAMPLE],
      ['blitz', 'black', 1],
      ['rapid', 'white', 1],
    ]);
  });

  it('игнорирует чужие партии и считает выборку', () => {
    expect(report.totalGames).toBe(MIN_SAMPLE + 2);
  });

  it('помечает маленькие выборки', () => {
    expect(report.sections.map((s) => s.insufficientData)).toEqual([false, true, true]);
  });

  it('строит дерево и список дебютов в секции', () => {
    const blitzWhite = report.sections[0]!;
    expect(blitzWhite.openings[0]).toMatchObject({ name: 'Ruy Lopez', share: 1 });
    expect(blitzWhite.tree[0]!.san).toBe('e4');
  });

  it('возвращает пустой отчёт без партий', () => {
    const empty = analyzeRepertoire([], HERO, { now: NOW });
    expect(empty).toMatchObject({ totalGames: 0, period: null, sections: [] });
  });
});
