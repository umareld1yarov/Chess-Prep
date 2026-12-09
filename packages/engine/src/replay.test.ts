import { describe, expect, it } from 'vitest';
import { replayGame } from './replay';
import { makeGame } from './testing';

describe('replayGame', () => {
  it('ходы с позициями до и после, до первого невозможного; один разбор на партию', () => {
    const game = makeGame({ id: 'r', moves: ['e4', 'e5', 'Nf3', 'Ke5', 'Nc3'] });
    const moves = replayGame(game);
    expect(moves.map((m) => m.lan)).toEqual(['e2e4', 'e7e5', 'g1f3']);
    expect(moves[2]?.before).toBe(moves[1]?.after);
    // Та же партия новым объектом (как из базы) — тот же результат без переигрывания.
    expect(replayGame({ ...game, moves: [...game.moves] })).toBe(moves);
  });
});
