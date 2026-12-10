import type { FastErrors } from '@chess-prep/engine';

const decimal = (x: number) => x.toFixed(1).replace('.', ',');
const per100 = (errors: number, moves: number) => (moves > 0 ? (errors / moves) * 100 : 0);
/** Ходов в каждой группе, чтобы сравнивать. */
const MIN_MOVES = 60;

/**
 * Спешка простыми словами: на быстрых ходах (когда время было) ошибок больше, чем когда
 * думаете, — или нет; мало ходов — «недостаточно данных».
 */
export function fastText(f: FastErrors): {
  title: string;
  text: string;
  /** Одна короткая фраза без цифр — цифры показываются плитками (`rates`). */
  short: string;
  tone: 'bad' | 'ok' | 'none';
  /** Ошибок на 100 ходов: быстрых и обдуманных; null — мало ходов. */
  rates: { fast: string; slow: string; threshold: number } | null;
} {
  if (f.fastMoves < MIN_MOVES || f.slowMoves < MIN_MOVES) {
    return {
      title: 'Недостаточно данных',
      text: 'Мало разобранных партий с часами, чтобы сравнить быстрые ходы и обдуманные.',
      short: 'Мало разобранных партий с часами, чтобы сравнить быстрые ходы и обдуманные.',
      tone: 'none',
      rates: null,
    };
  }
  const fast = per100(f.fastErrors, f.fastMoves);
  const slow = per100(f.slowErrors, f.slowMoves);
  const numbers =
    `Ошибок на 100 ходов: ${decimal(fast)}, когда ходите быстрее ${f.threshold} с, ` +
    `и ${decimal(slow)}, когда думаете (цейтнот и дебют не считаем)`;
  const rates = { fast: decimal(fast), slow: decimal(slow), threshold: f.threshold };
  if (f.significant) {
    const ratio = slow > 0 ? `в ${decimal(fast / slow)} раза чаще` : 'заметно чаще';
    return {
      title: `Спешите — ошибаетесь ${ratio}`,
      text: `${numbers}. Ход кажется очевидным — всё равно проверьте: шах, взятие, угроза.`,
      short: 'Ход кажется очевидным — всё равно проверьте: шах, взятие, угроза.',
      tone: 'bad',
      rates,
    };
  }
  return {
    title: 'Спешка — не ваша проблема',
    text:
      fast <= slow
        ? `${numbers}: на быстрых ходах вы ошибаетесь даже реже — обычно это очевидные ходы.`
        : `${numbers}: разница могла получиться случайно или слишком мала.`,
    short:
      fast <= slow
        ? 'На быстрых ходах ошибок даже меньше — обычно это очевидные ходы.'
        : 'Разница мала или могла получиться случайно.',
    tone: 'ok',
    rates,
  };
}
