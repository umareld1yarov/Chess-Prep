import { describe, expect, it } from 'vitest';
import {
  canMate,
  flagged,
  newClock,
  pressClock,
  remaining,
  timeControlLabel,
  timeControlOptions,
} from './clock';

describe('часы', () => {
  it('первый ход игрока бесплатный: часы пойдут после него', () => {
    let c = newClock({ white: 180, black: 180 });
    c = pressClock(c, 5_000, 2, false); // бот белыми, часы не пошли
    expect(c.since).toBeNull();
    c = pressClock(c, 20_000, 2, true); // ваш первый ход
    expect(c).toMatchObject({ turn: 'white', since: 20_000, left: { black: 180_000 } });
    c = pressClock(c, 23_000, 2, true); // бот думал 3 с, +2
    expect(c.left.white).toBe(179_000);
    expect(remaining(c, 'black', 33_000)).toBe(170_000);
    expect(remaining(c, 'white', 33_000)).toBe(179_000);
  });

  it('флаг — у того, чей ход и у кого кончилось время', () => {
    const c = { left: { white: 1_000, black: 50_000 }, turn: 'white' as const, since: 0 };
    expect(flagged(c, 999)).toBeNull();
    expect(flagged(c, 1_000)).toBe('white');
    expect(remaining(c, 'white', 5_000)).toBe(0);
  });

  it('матовать нечем: король с одной лёгкой фигурой', () => {
    expect(canMate('8/8/4k3/8/8/2N5/8/4K3 w - - 0 1', 'white')).toBe(false);
    expect(canMate('8/8/4k3/8/8/2NB4/8/4K3 w - - 0 1', 'white')).toBe(true);
    expect(canMate('8/8/4k3/8/8/8/4P3/4K3 w - - 0 1', 'white')).toBe(true);
    expect(canMate('8/8/4k3/8/8/8/4P3/4K3 w - - 0 1', 'black')).toBe(false);
  });
});

describe('контроль', () => {
  it('подписи как на площадках', () => {
    expect(timeControlLabel('180+2')).toBe('3+2');
    expect(timeControlLabel('30+0')).toBe('½+0');
    expect(timeControlLabel('1/86400')).toBe('1/86400');
  });

  it('обычный контроль — первым и по умолчанию; без него — первый типичный', () => {
    const { options, initial } = timeControlOptions('blitz', '180+2');
    expect(initial).toBe('180+2');
    expect(options[0]?.label).toBe('3+2 · как вы играете');
    expect(options.filter((o) => o.value === '180+2')).toHaveLength(1);
    expect(options.at(-1)).toEqual({ value: null, label: 'Без часов' });
    expect(timeControlOptions('rapid', null).initial).toBe('600+0');
    const rapid = timeControlOptions('rapid', '600');
    expect(rapid.initial).toBe('600+0');
    expect(rapid.options.filter((o) => o.value === '600+0')).toHaveLength(1);
    expect(timeControlOptions('blitz', '1/86400').initial).toBe('180+0');
    expect(timeControlOptions('correspondence', null).initial).toBeNull();
    // В рапиде — ещё «быстрая» 3+0 перед «Без часов», в блице её нет: там свои короткие.
    expect(rapid.options.at(-2)).toEqual({ value: '180+0', label: '3+0 · быстрая' });
    expect(timeControlOptions('blitz', null).options.map((o) => o.label)).not.toContain(
      '3+0 · быстрая',
    );
  });
});
