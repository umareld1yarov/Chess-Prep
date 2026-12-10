import {
  UNKNOWN_OPENING,
  type MyOpening,
  type OpeningSlot,
  type RepertoireSlot,
} from '@chess-prep/engine';
import { figurine } from './figurine';
import { percent, plural } from './format';
import { openingNameRu } from './opening-names';
import { OPENING_MIN_GAMES } from './openings-merge';

/** Отставание от своего обычного результата этим цветом, с которого дебют — проблема. */
export const BEHIND = 0.05;
/** Белыми самый частый первый ход — меньше этой доли партий: своего начала нет. */
const SCATTERED_SHARE = 0.6;
const SCATTERED_MIN_GAMES = 10;

/**
 * Не дебюты, а «всё остальное» после первых ходов — соперник ответил редким ходом:
 * учить там нечего, советовать их нельзя.
 */
export const GENERIC_FAMILIES = new Set([
  UNKNOWN_OPENING,
  "King's Pawn Opening",
  "King's Pawn Game",
  "King's Knight Opening",
  "Queen's Pawn Game",
]);

export const SLOT_TITLE: Record<OpeningSlot, string> = {
  white: 'Белыми',
  e4: 'Чёрными против 1.e4',
  d4: 'Чёрными против 1.d4',
  other: 'Чёрными против других ходов',
};

export interface RepertoireAdvice {
  kind: 'losing' | 'scattered' | 'main';
  slot: OpeningSlot;
  opening: MyOpening;
  text: string;
}

/** Обычный результат цветом: все партии слотов этого цвета. */
export function colorBaseline(slots: readonly RepertoireSlot[], color: 'white' | 'black') {
  const list = slots.filter((s) => s.color === color);
  const games = list.reduce((n, s) => n + s.games, 0);
  return games > 0 ? list.reduce((n, s) => n + s.points, 0) / games : null;
}

/** Отстаёт ли дебют от обычного результата цветом (от 5 партий). */
export function isBehind(o: MyOpening, baseline: number | null): boolean {
  return (
    baseline !== null && o.games >= OPENING_MIN_GAMES && o.points / o.games <= baseline - BEHIND
  );
}

const games = (n: number) => `${n} ${plural(n, ['партия', 'партии', 'партий'])}`;
const named = (o: MyOpening) => `«${openingNameRu(o.family)}»`;

/**
 * Один совет по репертуару: где больше всего очков уходит (от 5 партий и на 5 п. п. хуже
 * обычного, не «редкие ответы»), иначе — белыми нет своего первого хода, иначе — самый частый.
 */
export function repertoireAdvice(slots: readonly RepertoireSlot[]): RepertoireAdvice | null {
  const losing = slots
    .flatMap((s) => {
      const base = colorBaseline(slots, s.color);
      if (base === null) return [];
      return s.openings
        .filter((o) => !GENERIC_FAMILIES.has(o.family) && isBehind(o, base))
        .map((o) => ({ s, o, base, lost: base * o.games - o.points }));
    })
    .sort((a, b) => b.lost - a.lost)[0];
  if (losing) {
    const { s, o, base } = losing;
    return {
      kind: 'losing',
      slot: s.slot,
      opening: o,
      text: `${SLOT_TITLE[s.slot]} больше всего очков уходит, когда на доске ${named(o)}: ${games(o.games)}, набрано ${percent(o.points / o.games)} — а обычно ${s.color === 'white' ? 'белыми' : 'чёрными'} ${percent(base)}. Посмотрите, где именно вы ошибаетесь.`,
    };
  }
  const white = slots.find((s) => s.slot === 'white');
  const first = white?.firstMoves;
  const top = white?.openings.find((o) => !GENERIC_FAMILIES.has(o.family));
  if (
    white &&
    first &&
    top &&
    first.length >= 3 &&
    white.games >= SCATTERED_MIN_GAMES &&
    (first[0]?.games ?? 0) / white.games < SCATTERED_SHARE
  ) {
    const moves = first
      .slice(0, 3)
      .map((f) => `1.${figurine(f.move)} — ${f.games}`)
      .join(', ');
    return {
      kind: 'scattered',
      slot: 'white',
      opening: top,
      text: `Белыми вы начинаете по-разному: ${moves}. Выберите один первый ход и разберитесь в его идеях — меньше думать в начале, больше времени на середину партии.`,
    };
  }
  const main = [...slots]
    .sort((a, b) => b.games - a.games)
    .map((s) => ({ s, o: s.openings.find((o) => !GENERIC_FAMILIES.has(o.family)) }))
    .find(({ o }) => o && o.games >= 3);
  if (!main?.o) return null;
  return {
    kind: 'main',
    slot: main.s.slot,
    opening: main.o,
    text: `${SLOT_TITLE[main.s.slot]} чаще всего у вас ${named(main.o)} (${games(main.o.games)}). Посмотрите вашу обычную линию и где в ней ошибки.`,
  };
}
