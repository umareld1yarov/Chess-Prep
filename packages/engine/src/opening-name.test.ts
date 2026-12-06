import { describe, expect, it } from 'vitest';
import { normalizeOpeningName, openingFamily, openingFamilyKey } from './opening-name';

describe('normalizeOpeningName', () => {
  it('превращает URL Chess.com в читаемое имя без ходов', () => {
    expect(
      normalizeOpeningName(
        'https://www.chess.com/openings/Sicilian-Defense-Najdorf-Variation-6.Be3',
      ),
    ).toBe('Sicilian Defense Najdorf Variation');
    expect(normalizeOpeningName('Caro-Kann-Defense-Advance-Variation-3...Bf5')).toBe(
      'Caro Kann Defense Advance Variation',
    );
  });

  it('не трогает имена Lichess', () => {
    expect(normalizeOpeningName('Caro-Kann Defense: Advance Variation')).toBe(
      'Caro-Kann Defense: Advance Variation',
    );
  });
});

describe('openingFamily', () => {
  it('берёт часть до двоеточия', () => {
    expect(openingFamily('Sicilian Defense: Najdorf Variation, English Attack')).toBe(
      'Sicilian Defense',
    );
  });
});

describe('openingFamily для слагов Chess.com', () => {
  it('обрезает вариант после Defense / Game / Opening', () => {
    expect(openingFamily('Sicilian-Defense-Alapin-Variation-2...Nf6')).toBe('Sicilian Defense');
    expect(openingFamily('Ruy-Lopez-Opening-Morphy-Defense')).toBe('Ruy Lopez Opening');
  });
});

describe('openingFamilyKey', () => {
  it('совпадает для написаний с разных платформ', () => {
    expect(openingFamilyKey("Queen's Pawn Game")).toBe(openingFamilyKey('Queens Pawn Opening'));
    expect(openingFamilyKey('Caro-Kann Defense')).toBe(openingFamilyKey('Caro Kann Defense'));
    expect(openingFamilyKey('Ruy Lopez')).toBe(openingFamilyKey('Ruy Lopez Opening'));
  });
});
