import { describe, expect, it } from 'vitest';
import { openingNameRu } from './opening-names';

describe('openingNameRu', () => {
  it('семейства по словарю', () => {
    expect(openingNameRu("Queen's Pawn Game")).toBe('Дебют ферзевой пешки');
    expect(openingNameRu('Ruy Lopez')).toBe('Испанская партия');
    expect(openingNameRu("Petrov's Defense")).toBe('Русская партия');
  });

  it('варианты — правилами, частые шахматисты — в родительном падеже', () => {
    expect(openingNameRu('Sicilian Defense: Najdorf Variation')).toBe(
      'Сицилианская защита: вариант Найдорфа',
    );
    expect(openingNameRu('French Defense: Advance Variation, Paulsen Attack')).toBe(
      'Французская защита: вариант с продвижением, атака Паульсена',
    );
    expect(openingNameRu("Queen's Gambit Declined: Exchange Variation")).toBe(
      'Отказанный ферзевый гамбит: разменный вариант',
    );
    expect(openingNameRu('Ruy Lopez: Steinitz Defense')).toBe('Испанская партия: защита Стейница');
    expect(openingNameRu('Englund Gambit Declined: Reversed French')).toBe(
      'Гамбит Энглунда (отказанный): Reversed French',
    );
  });

  it('редкое семейство без словаря', () => {
    expect(openingNameRu('Kangaroo Defense')).toBe('Защита Kangaroo');
    expect(openingNameRu('Amar Opening: Paris Gambit')).toBe('Дебют Amar: гамбит Paris');
  });

  it('вариант с запятыми без семейства и два разных дебюта королевской пешки', () => {
    expect(openingNameRu('Two Knights Defense, Knight Attack, Normal')).toBe(
      'Защита двух коней, атака конём, обычный',
    );
    expect(openingNameRu("King's Pawn Game")).not.toBe(openingNameRu("King's Pawn Opening"));
  });

  it('вариант по стране — прилагательным, а не латиницей', () => {
    expect(openingNameRu('Four Knights Game: Italian Variation')).toBe(
      'Дебют четырёх коней: итальянский вариант',
    );
    expect(openingNameRu('Italian Game: Anti-Fried Liver Defense')).toBe(
      'Итальянская партия: защита от «жареной печени»',
    );
    expect(openingNameRu("Queen's Pawn Game: London System, with e6")).toBe(
      'Дебют ферзевой пешки: лондонская система, с e6',
    );
  });
});
