import type { Color } from '@chess-prep/engine';

/** Стиль игры: «атаковать, как Таль» или «надёжно» (в том числе когда устроит ничья). */
export type OpeningStyle = 'attack' | 'solid';

/** Ход основной линии; `why` — зачем он, простыми словами (у важных ходов). */
export interface GuideMove {
  san: string;
  why?: string;
}

/**
 * Важный момент дебюта — линия от начальной позиции с выводом в конце:
 * `trap` — ловушка, которую ставите вы; `mistake` — ошибка, которую нельзя делать;
 * `plan` — как выглядит план на доске.
 */
export interface GuideMoment {
  kind: 'trap' | 'mistake' | 'plan';
  title: string;
  moves: string[];
  text: string;
  /** Линия кончается матом — проверяет тест. */
  mate?: boolean;
}

/**
 * Дебют «понять, а не заучить»: цель, ходы с объяснением, идеи, когда работает и когда нет,
 * важные моменты. Все ходы проверяются тестом по правилам (chess.js).
 */
export interface OpeningGuide {
  slug: string;
  name: string;
  /** За кого играете этим дебютом. */
  side: Color;
  /** Для чёрных — против какого первого хода белых. */
  against?: 'e4' | 'd4';
  style: OpeningStyle;
  /** Английское название семейства, как в базе дебютов: для ваших партий и тренировки. */
  family: string;
  /** Часть названия варианта (Smith-Morra, Dragon…), если дебют — вариант внутри семейства. */
  variation?: string;
  /** Сколько первых полуходов показать в списке (до характерного хода); по умолчанию 7. */
  preview?: number;
  /** Одна строка для списка. */
  tagline: string;
  /** Цель дебюта: чего добиваетесь. */
  goal: string;
  line: GuideMove[];
  /** 3–5 главных идей. */
  ideas: string[];
  works: string[];
  fails: string[];
  moments: GuideMoment[];
}
