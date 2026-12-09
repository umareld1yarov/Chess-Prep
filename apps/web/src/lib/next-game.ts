import {
  motifGroup,
  SESSION_GAP_MS,
  type FastErrors,
  type Gifts,
  type LastGameReview,
  type TiltReport,
} from '@chess-prep/engine';
import { percent, plural } from './format';
import { MOTIF_HABIT } from './motif-text';
import { timesText, type habitStats } from './scout';

/** Одна мысль на следующую партию: что делать и почему (с цифрами). */
export interface NextGameTip {
  title: string;
  text: string;
  action?: { label: string; href: string };
}

type Habit = ReturnType<typeof habitStats>;

/** Подарков упускаете много: от 20 его ошибок, и хотя бы 40% не наказаны. */
const givesAway = (g: Gifts) => g.total >= 20 && (g.total - g.punished) / g.total >= 0.4;

const decimal = (x: number) => x.toFixed(1).replace('.', ',');

function habitInGame(last: LastGameReview, habit: Habit): boolean {
  if (!habit?.group) return false;
  return last.moments.some(
    (m) => m.kind !== 'punished' && motifGroup(m.mistake.motif.type) === habit.group,
  );
}

function hasteRatio(fast: FastErrors | undefined): string | null {
  if (!fast?.significant || fast.fastMoves === 0) return null;
  const quick = fast.fastErrors / fast.fastMoves;
  const calm = fast.slowMoves > 0 ? fast.slowErrors / fast.slowMoves : 0;
  return calm > 0 ? `в ${decimal(quick / calm)} раза чаще` : 'заметно чаще';
}

/**
 * Что взять с собой в следующую партию — одна, самая насущная вещь: свежее поражение при
 * тильте → перерыв; проиграли по времени → часы; в этой партии снова главная привычка →
 * «шах, взятие, угроза»; спешка → проверять и очевидные ходы; иначе — главная привычка.
 * Каждый совет — только при данных, которые его подтверждают; нечего сказать — null.
 */
export function nextGameTip({
  last,
  habit,
  tilt,
  fast,
  gifts,
  now,
  trainHref,
}: {
  last: LastGameReview;
  habit: Habit;
  tilt: TiltReport;
  fast?: FastErrors;
  /** Подарки соперника по всем разобранным партиям. */
  gifts?: Gifts;
  now: number;
  trainHref: string;
}): NextGameTip | null {
  const train = (focus: string) => `${trainHref}&focus=${focus}`;
  if (last.outcome === 'loss' && now - last.playedAt < SESSION_GAP_MS && tilt.tilts) {
    return {
      title: 'Сначала перерыв 10–15 минут',
      text:
        `Сразу после поражения вы набираете ${percent(tilt.afterLoss.score)} вместо обычных ` +
        `${percent(tilt.baseline)}. Реванш на эмоциях — частая причина второго поражения подряд.`,
    };
  }
  if (last.onTime === 'me') {
    return {
      title: 'Следите за часами с середины партии',
      text: 'Эту партию вы проиграли по времени. Не тратьте много в дебюте и оставляйте запас на конец — в цейтноте ошибаются все.',
      action: { label: 'Ошибки в цейтноте', href: train('time') },
    };
  }
  const check = { label: 'Проверка перед ходом', href: train('check') };
  if (habit && habitInGame(last, habit)) {
    return {
      title: 'Перед каждым ходом: шах, взятие, угроза',
      text: `В этой партии снова: вы ${MOTIF_HABIT.self[habit.type]} — ${timesText(habit.count, habit.games)}.`,
      action: habit.group ? { label: 'Тренировать эту привычку', href: train(habit.group) } : check,
    };
  }
  const missed = last.gifts ? last.gifts.total - last.gifts.punished : 0;
  if (missed > 0 && gifts && givesAway(gifts)) {
    return {
      title: 'После его хода: что он оставил без защиты?',
      text: `В этой партии вы упустили ${missed} ${plural(missed, ['подарок', 'подарка', 'подарков'])} соперника, а всего наказываете ${gifts.punished} из ${gifts.total} его ошибок.`,
      action: { label: 'Подарки соперника', href: train('gift') },
    };
  }
  const ratio = hasteRatio(fast);
  if (ratio) {
    return {
      title: 'Очевидный ход — тоже проверьте',
      text: `Когда время есть, а вы ходите быстро, ошибок ${ratio}, чем когда думаете. Пара секунд на «шах, взятие, угроза» дешевле зевка.`,
      action: check,
    };
  }
  if (habit) {
    return {
      title: 'Перед каждым ходом: шах, взятие, угроза',
      text: `Главное, что стоит вам очков: вы ${MOTIF_HABIT.self[habit.type]} — ${timesText(habit.count, habit.games)}.`,
      action: habit.group ? { label: 'Тренировать эту привычку', href: train(habit.group) } : check,
    };
  }
  return null;
}
