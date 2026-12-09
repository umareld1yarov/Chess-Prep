import { describe, expect, it } from 'vitest';
import { gameFingerprint, gameMemo } from './game-memo';
import { makeGame } from './testing';

describe('запоминание разбора партии', () => {
  it('та же партия новым объектом — тот же результат без пересчёта', () => {
    const memo = gameMemo<number>();
    let computed = 0;
    const game = makeGame({ id: 'a', evals: [{ cp: 20 }, { cp: 30, best: 'e2e4' }] });
    const copy = structuredClone(game);
    expect(memo(game, 'white', () => ++computed)).toBe(1);
    expect(memo(copy, 'white', () => ++computed)).toBe(1);
    expect(memo(copy, 'black', () => ++computed)).toBe(2);
  });

  it('другие оценки — другой отпечаток', () => {
    const a = makeGame({ id: 'a', evals: [{ cp: 20 }] });
    expect(gameFingerprint(a)).not.toBe(gameFingerprint({ ...a, evals: [{ cp: 21 }] }));
    expect(gameFingerprint(a)).not.toBe(
      gameFingerprint({ ...a, evals: [{ cp: 20, best: 'e2e4' }] }),
    );
    expect(gameFingerprint(a)).not.toBe(gameFingerprint({ ...a, evals: undefined }));
  });

  it('хранит не больше limit, вытесняя самые давние', () => {
    const memo = gameMemo<number>(2);
    let computed = 0;
    const g = (id: string) => makeGame({ id });
    memo(g('a'), '', () => ++computed);
    memo(g('b'), '', () => ++computed);
    memo(g('a'), '', () => ++computed); // a снова свежая
    memo(g('c'), '', () => ++computed); // вытесняет b
    expect(computed).toBe(3);
    memo(g('a'), '', () => ++computed);
    expect(computed).toBe(3);
    memo(g('b'), '', () => ++computed);
    expect(computed).toBe(4);
  });
});
