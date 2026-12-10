import { motifGroup, type MotifGroup } from '../mistakes/motif-group';
import { mainMotif } from '../mistakes/motif-stats';
import type { MistakeReport } from '../mistakes/report';
import { isClearPosition } from './difficulty';
import type { TrainingPosition } from './positions';
import { sameAnswer, withoutSameAnswer } from './same-answer';
import type { CardState } from './spaced-repetition';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Позиций в тренировке на сегодня: ~1 минута на позицию — 10–15 минут. */
export const DAILY_SIZE = 12;
/**
 * Тонких позиций (лучший ход — тихий, его не находят, а угадывают) не больше стольких:
 * остальное — явные, где ход что-то даёт сразу. Добираем тонкими, только если явных не хватило.
 */
export const MAX_SUBTLE = 3;
/** «Партии последних дней»: сыгранные не раньше стольких дней назад. */
export const RECENT_DAYS = 3;

/** Почему позиция попала в тренировку на сегодня. */
export type DailyReason = 'review' | 'habit' | 'opening' | 'gift' | 'check' | 'recent' | 'fresh';

/** Сколько позиций каждого вида берём (по порядку); остаток добирается новыми. */
const QUOTA: Record<Exclude<DailyReason, 'fresh'>, number> = {
  review: 5,
  habit: 3,
  opening: 1,
  gift: 2,
  check: 2,
  recent: 3,
};

export interface DailySession {
  items: TrainingPosition[];
  /** Для каждой позиции — почему она здесь. */
  reasons: DailyReason[];
  /** Позиции с шагом «Проверка перед ходом»: сначала ответ соперника, потом свой ход. */
  steps: ('check' | null)[];
  counts: Record<DailyReason, number>;
  /** Тема главной привычки, по которой подобраны позиции; null — привычки нет. */
  habit: MotifGroup | null;
  /** Позиций из ошибок всего — чтобы честно сказать, если тренировать нечего. */
  total: number;
}

/**
 * Тема главной привычки: как задача недели — главный вид ошибки в основном контроле
 * (где больше всего разобранных партий). null — данных мало или для темы нет тренировки.
 */
export function habitGroup(report: MistakeReport): MotifGroup | null {
  const section = report.sections.find((s) => !s.insufficientData);
  const main = section && mainMotif(section.motifs);
  return main ? motifGroup(main.type) : null;
}

const byLoss = (a: TrainingPosition, b: TrainingPosition) => b.loss - a.loss;

/**
 * Тренировка на сегодня — одна кнопка вместо выбора темы: что пора повторить (SM-2),
 * позиции главной привычки недели, подарки соперника (если их часто упускаете),
 * «Проверка перед ходом», ошибки из партий последних
 * дней и, если места осталось, самые дорогие новые ошибки. Позиции, которым ещё рано
 * на повтор, не берём. Тонких позиций — не больше `MAX_SUBTLE`.
 */
export function buildDailySession(
  positions: readonly TrainingPosition[],
  cards: ReadonlyMap<string, CardState>,
  now: number,
  habit: MotifGroup | null,
  {
    size = DAILY_SIZE,
    gifts = false,
  }: {
    size?: number;
    /** Подарки соперника упускаете часто (missesGifts) — 2 позиции «наказать его ошибку». */
    gifts?: boolean;
  } = {},
): DailySession {
  const due = positions
    .filter((p) => {
      const card = cards.get(p.id);
      return card !== undefined && card.dueAt <= now;
    })
    .sort((a, b) => (cards.get(a.id)?.dueAt ?? 0) - (cards.get(b.id)?.dueAt ?? 0));
  const fresh = positions.filter((p) => !cards.has(p.id)).sort(byLoss);
  // Проверку делаем на новой позиции или на той, что пора повторить.
  const dueIds = new Set(due.map((p) => p.id));
  const checkable = positions
    .filter((p) => p.threat !== undefined && (!cards.has(p.id) || dueIds.has(p.id)))
    .sort(byLoss);

  const picked = new Map<string, { p: TrainingPosition; reason: DailyReason }>();
  let subtle = 0;
  const take = (
    list: readonly TrainingPosition[],
    reason: DailyReason,
    n: number,
    anySubtle = false,
  ) => {
    let added = 0;
    for (const p of list) {
      if (added >= n || picked.size >= size) break;
      if (picked.has(p.id)) continue;
      if ([...picked.values()].some((c) => sameAnswer(c.p, p))) continue;
      const clear = isClearPosition(p);
      if (!clear && !anySubtle && subtle >= MAX_SUBTLE) continue;
      if (!clear) subtle += 1;
      picked.set(p.id, { p, reason });
      added += 1;
    }
  };

  take(due, 'review', QUOTA.review);
  if (habit) {
    take(
      fresh.filter((p) => motifGroup(p.motif.type) === habit),
      'habit',
      QUOTA.habit,
    );
  }
  // Привычка в дебюте: одна в день, пока не исправлена (повтор идёт своим чередом).
  take(
    fresh
      .filter((p) => p.habit !== undefined)
      .sort((a, b) => (b.habit?.times ?? 0) - (a.habit?.times ?? 0)),
    'opening',
    QUOTA.opening,
    true,
  );
  if (gifts)
    take(
      fresh.filter((p) => p.gift !== undefined),
      'gift',
      QUOTA.gift,
    );
  take(checkable, 'check', QUOTA.check);
  take(
    fresh
      .filter((p) => p.playedAt >= now - RECENT_DAYS * DAY_MS)
      .sort((a, b) => b.playedAt - a.playedAt),
    'recent',
    QUOTA.recent,
  );
  take(fresh, 'fresh', size);
  take(due, 'review', size);
  // Явных не хватило — лучше тонкие, чем короткая тренировка.
  take(fresh, 'fresh', size, true);
  take(due, 'review', size, true);

  const chosen = [...picked.values()];
  const counts: Record<DailyReason, number> = {
    review: 0,
    habit: 0,
    opening: 0,
    gift: 0,
    check: 0,
    recent: 0,
    fresh: 0,
  };
  for (const c of chosen) counts[c.reason] += 1;
  return {
    items: chosen.map((c) => c.p),
    reasons: chosen.map((c) => c.reason),
    steps: chosen.map((c) => (c.reason === 'check' ? 'check' : null)),
    counts,
    habit,
    total: positions.length,
  };
}

/** Сколько самых дорогих ошибок недели решать за раз: больше — уже не «за вечер». */
export const WEEK_SIZE = 20;

/**
 * Самые дорогие ошибки последних `days` дней одной сессией (не больше `max`): по партиям
 * от свежих к старым, внутри партии — по ходу партии. Без расписания повторов —
 * «решить ошибки недели».
 */
export function recentPositions(
  positions: readonly TrainingPosition[],
  now: number,
  days = 7,
  max = WEEK_SIZE,
): TrainingPosition[] {
  return withoutSameAnswer(
    positions.filter((p) => !p.habit && p.playedAt >= now - days * DAY_MS).sort(byLoss),
  )
    .slice(0, max)
    .sort((a, b) => b.playedAt - a.playedAt || a.moveNumber - b.moveNumber);
}
