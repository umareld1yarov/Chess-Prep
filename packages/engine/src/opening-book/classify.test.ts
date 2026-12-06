import { describe, expect, it } from 'vitest';
import { classifyOpening, splitOpeningName } from './classify';

describe('classifyOpening', () => {
  it('находит самый глубокий известный вариант', () => {
    const najdorf = 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'.split(' ');
    expect(classifyOpening(najdorf)).toMatchObject({
      eco: 'B90',
      family: 'Sicilian Defense',
      variation: 'Najdorf Variation',
      ply: 10,
    });
  });

  it('продолжает определять дебют, когда партия вышла из книги', () => {
    const result = classifyOpening(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'h6', 'h3', 'h5']);
    expect(result).toMatchObject({ family: 'Ruy Lopez' });
    expect(result!.ply).toBeLessThanOrEqual(6);
  });

  it('учитывает перестановку ходов', () => {
    const viaD4 = classifyOpening(['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4']);
    const viaC4 = classifyOpening(['c4', 'e6', 'Nc3', 'Nf6', 'd4', 'Bb4']);
    expect(viaD4?.family).toBe('Nimzo-Indian Defense');
    expect(viaC4?.name).toBe(viaD4?.name);
  });

  it('называет даже редкие первые ходы', () => {
    expect(classifyOpening(['Nh3'])?.family).toBe('Amar Opening');
  });

  it('останавливается на некорректном ходе', () => {
    expect(classifyOpening(['e4', 'Ke5'])).toMatchObject({ ply: 1 });
    expect(classifyOpening([])).toBeNull();
  });
});

describe('splitOpeningName', () => {
  it('делит название на семейство и вариант', () => {
    expect(splitOpeningName("King's Indian Defense: Normal Variation")).toEqual({
      family: "King's Indian Defense",
      variation: 'Normal Variation',
    });
    expect(splitOpeningName('Italian Game')).toEqual({ family: 'Italian Game', variation: null });
  });
});
