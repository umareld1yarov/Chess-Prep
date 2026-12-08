import type { TimeProblem, TroubleErrors } from '@chess-prep/engine';
import type { Perspective } from '@/lib/perspective';

/** Во сколько раз в цейтноте ошибок больше, чем в спокойной игре: «в 3 раза». */
export function troubleRatio(e: TroubleErrors): string {
  const calm = e.calmErrors / Math.max(1, e.calmMoves);
  const trouble = e.troubleErrors / Math.max(1, e.troubleMoves);
  if (calm === 0) return 'намного';
  const x = Math.round((trouble / calm) * 10) / 10;
  const word = Number.isInteger(x) && x >= 5 ? 'раз' : 'раза';
  return `в ${String(x).replace('.', ',')} ${word}`;
}

interface Texts {
  title: string;
  ok: string;
  problem: Record<TimeProblem, (e: TroubleErrors | null) => string>;
}

export const TIME_TEXT: Record<Perspective, Texts> = {
  self: {
    title: 'Игра со временем',
    ok: 'Со временем у вас порядок: цейтнот — не главная причина потерянных очков.',
    problem: {
      flagging: () =>
        'Вы часто проигрываете по времени. В спокойных позициях играйте быстрее: ' +
        'хватает хорошего хода, идеальный искать не нужно.',
      'trouble-errors': (e) =>
        `В цейтноте вы ошибаетесь ${e ? troubleRatio(e) : 'намного'} чаще. ` +
        'Цель — подходить к середине партии хотя бы с половиной времени.',
      'slow-opening': () =>
        'На дебют вы тратите заметно больше соперников. Выучите первые ходы своих дебютов — ' +
        'сэкономленное время пригодится в миттельшпиле.',
    },
  },
  opponent: {
    title: 'Соперник и часы',
    ok: 'Со временем у соперника порядок: на цейтнот не рассчитывайте.',
    problem: {
      flagging: () =>
        'Соперник часто проигрывает по времени. Не упрощайте позицию, держите напряжение ' +
        'и играйте быстро.',
      'trouble-errors': (e) =>
        `В цейтноте соперник ошибается ${e ? troubleRatio(e) : 'намного'} чаще. ` +
        'Затягивайте борьбу и усложняйте, когда у него мало времени.',
      'slow-opening': () =>
        'Соперник долго думает в дебюте. Выберите редкое продолжение — он потратит ещё больше.',
    },
  },
};
