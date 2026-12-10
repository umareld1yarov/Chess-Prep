import { describe, expect, it } from 'vitest';
import type { CurveMark } from './curve';
import { gameVerdict } from './verdict';

/** График белых: шансы после каждого полухода (чётные — ходы белых). */
const curve = (points: number[], marks: CurveMark[] = []) => ({ points, marks });
const verdict = (
  points: number[],
  over: Partial<Parameters<typeof gameVerdict>[0]> = {},
  marks: CurveMark[] = [],
) => gameVerdict({ color: 'white', outcome: 'win', curve: curve(points, marks), ...over });

describe('gameVerdict', () => {
  it('без графика — null', () => {
    expect(gameVerdict({ color: 'white', outcome: 'win' })).toBeNull();
  });

  it('победа по времени в проигранной позиции: где ушёл перевес', () => {
    const blunder: CurveMark = { ply: 4, side: 'me', kind: 'blunder', san: 'Rd1' };
    const v = verdict([0.5, 0.5, 0.55, 0.5, 0.15, 0.15], { onTime: 'opponent' }, [blunder]);
    expect(v).toEqual({
      kind: 'won-on-time-lost',
      turn: { ply: 4, moveNumber: 3, side: 'me', san: 'Rd1', error: 'blunder' },
    });
  });

  it('победа по времени в равной позиции', () => {
    expect(verdict([0.5, 0.45, 0.5, 0.5], { onTime: 'opponent' })).toEqual({ kind: 'won-on-time' });
  });

  it('отыгрались: решил зевок соперника', () => {
    expect(verdict([0.5, 0.5, 0.2, 0.2, 0.2, 0.9, 1])).toMatchObject({
      kind: 'comeback',
      turn: { ply: 5, side: 'opponent' },
    });
  });

  it('довели перевес: с какого хода был выигрыш', () => {
    expect(verdict([0.5, 0.5, 0.55, 0.8, 0.85, 0.9, 1])).toMatchObject({
      kind: 'converted',
      turn: { ply: 3, moveNumber: 2, side: 'opponent' },
    });
  });

  it('победа без перевеса на доске — просто победа', () => {
    expect(verdict([0.5, 0.55, 0.5, 0.6])).toEqual({ kind: 'won' });
  });

  it('проиграли выигранную', () => {
    expect(
      verdict([0.5, 0.9, 0.9, 0.9, 0.2, 0.1], { outcome: 'loss', missedWin: {} }),
    ).toMatchObject({ kind: 'lost-won', turn: { ply: 4, side: 'me' } });
  });

  it('поражение по времени, на доске не хуже', () => {
    expect(verdict([0.5, 0.5, 0.6, 0.55], { outcome: 'loss', onTime: 'me' })).toEqual({
      kind: 'lost-on-time',
    });
  });

  it('поражение: решила одна ошибка, иначе переиграли постепенно', () => {
    expect(verdict([0.5, 0.5, 0.2, 0.15], { outcome: 'loss' })).toMatchObject({
      kind: 'lost-blunder',
      turn: { ply: 2 },
    });
    expect(verdict([0.5, 0.45, 0.4, 0.35, 0.3, 0.2], { outcome: 'loss' })).toEqual({
      kind: 'lost',
    });
  });

  it('ничья: в выигранной, спасли проигранную, равная', () => {
    const draw = { outcome: 'draw' as const };
    expect(verdict([0.5, 0.9, 0.5, 0.5], { ...draw, missedWin: {} })?.kind).toBe('drew-won');
    expect(verdict([0.5, 0.1, 0.3, 0.5], draw)).toEqual({ kind: 'saved' });
    expect(verdict([0.5, 0.5, 0.55, 0.5], draw)).toEqual({ kind: 'drew' });
  });

  it('чёрными: свои ходы — нечётные полуходы', () => {
    const v = gameVerdict({
      color: 'black',
      outcome: 'loss',
      curve: curve([0.5, 0.5, 0.5, 0.1]),
    });
    expect(v).toMatchObject({ kind: 'lost-blunder', turn: { ply: 3, side: 'me', moveNumber: 2 } });
  });
});
