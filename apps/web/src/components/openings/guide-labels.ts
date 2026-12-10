import type { OpeningGuide, OpeningStyle } from '@/content/openings';

export const STYLE_LABEL: Record<OpeningStyle, string> = {
  attack: 'Атаковать, как Таль',
  solid: 'Играть надёжно',
};

export const STYLE_TEXT: Record<OpeningStyle, string> = {
  attack: 'Жертвы, открытые линии, атака на короля. Острые позиции, где решает расчёт.',
  solid: 'Крепкие пешки и мало риска. Подходит и тогда, когда устроит ничья.',
};

/** «За белых», «За чёрных против 1.e4». */
export function sideLabel(g: Pick<OpeningGuide, 'side' | 'against'>): string {
  if (g.side === 'white') return 'За белых';
  return g.against ? `За чёрных против 1.${g.against}` : 'За чёрных';
}

export const MOMENT_LABEL = {
  trap: 'Ваша ловушка',
  mistake: 'Не попадитесь',
  plan: 'План на доске',
} as const;
