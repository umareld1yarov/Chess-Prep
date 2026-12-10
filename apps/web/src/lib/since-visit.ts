import { VISIT_GAMES, type VisitGame } from '@chess-prep/engine';
import { plural } from './format';

/** Кусок строки «С прошлого входа»: факт и его окраска. */
export interface VisitPart {
  text: string;
  tone: 'good' | 'bad' | 'neutral';
  /** Повторённая привычка в дебюте — ведёт в тренировку привычек. */
  habit?: true;
}

/** Сравнивать зевки: своих ходов в новых партиях и в партиях до прошлого входа. */
const MIN_NEW_MOVES = 20;
const MIN_BASE_MOVES = 200;
/** Как в прогрессе: «больше» / «меньше» — только если не похоже на случайность. */
const Z = 1.96;
/** Сколько привычек в дебюте называть. */
const MAX_HABITS = 2;

const sum = (list: readonly VisitGame[], f: (g: VisitGame) => number) =>
  list.reduce((s, g) => s + f(g), 0);

/** `capped` — новых партий больше, чем отдал движок: счёт — по последним из них. */
function scorePart(fresh: readonly VisitGame[], capped: boolean): VisitPart {
  const n = fresh.length;
  const count = (o: VisitGame['outcome']) => fresh.filter((g) => g.outcome === o).length;
  const score = [`+${count('win')}`, count('draw') ? `=${count('draw')}` : '', `−${count('loss')}`]
    .filter(Boolean)
    .join(' ');
  const word = plural(n, ['новая партия', 'новые партии', 'новых партий']);
  const text = capped ? `${n}+ новых партий, последние ${n}: ${score}` : `${n} ${word}: ${score}`;
  return { text, tone: 'neutral' };
}

/** Зевки в новых разобранных партиях против обычной частоты (Пуассон, z ≥ 1,96). */
function blunderPart(fresh: readonly VisitGame[], base: readonly VisitGame[]): VisitPart | null {
  const isAnalyzed = (g: VisitGame) => g.moves !== null;
  const now = fresh.filter(isAnalyzed);
  const before = base.filter(isAnalyzed);
  const moves = sum(now, (g) => g.moves ?? 0);
  const baseMoves = sum(before, (g) => g.moves ?? 0);
  if (moves < MIN_NEW_MOVES || baseMoves < MIN_BASE_MOVES) return null;
  const observed = sum(now, (g) => g.blunders);
  const expected = (sum(before, (g) => g.blunders) / baseMoves) * moves;
  if (expected <= 0) return null;
  const z = (observed - expected) / Math.sqrt(expected);
  const usual = `обычно ~${Math.max(1, Math.round(expected))}`;
  if (observed === 0) return { text: 'без зевков', tone: 'good' };
  if (z <= -Z) return { text: `зевков меньше: ${observed} (${usual})`, tone: 'good' };
  if (z >= Z) return { text: `зевков больше: ${observed} (${usual})`, tone: 'bad' };
  return null;
}

/** Привычки в дебюте в новых партиях: повторили или нет (сначала повторённые). */
function habitParts(fresh: readonly VisitGame[]): VisitPart[] {
  const byLabel = new Map<string, { reached: number; repeated: number }>();
  for (const g of fresh) {
    for (const h of g.habits) {
      const c = byLabel.get(h.label) ?? { reached: 0, repeated: 0 };
      c.reached += 1;
      if (h.repeated) c.repeated += 1;
      byLabel.set(h.label, c);
    }
  }
  return [...byLabel]
    .map(([label, c]): VisitPart =>
      c.repeated > 0
        ? { text: `снова ${label}`, tone: 'bad', habit: true }
        : { text: `${label} не повторили`, tone: 'good' },
    )
    .sort((a, b) => (a.tone === 'bad' ? 0 : 1) - (b.tone === 'bad' ? 0 : 1))
    .slice(0, MAX_HABITS);
}

/**
 * «С прошлого входа»: что реально изменилось — новые партии и счёт, зевки против обычного,
 * привычки в дебюте. Первый заход или новых партий нет — null (строки нет).
 */
export function sinceVisitParts(
  games: readonly VisitGame[],
  lastVisit: number | null,
): VisitPart[] | null {
  if (lastVisit === null) return null;
  const fresh = games.filter((g) => g.playedAt > lastVisit);
  if (fresh.length === 0) return null;
  const base = games.filter((g) => g.playedAt <= lastVisit);
  const capped = base.length === 0 && games.length >= VISIT_GAMES;
  const blunders = blunderPart(fresh, base);
  return [scorePart(fresh, capped), ...(blunders ? [blunders] : []), ...habitParts(fresh)];
}
