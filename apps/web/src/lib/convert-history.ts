/**
 * «Доведи до победы» в этом браузере: итоги прошлых сессий и результат каждой позиции,
 * чтобы показать «в прошлый раз довели 1 из 5, сейчас 3 из 5». База не нужна —
 * localStorage, как история гостя в тренировке.
 */
export interface ConvertRun {
  at: number;
  won: number;
  total: number;
}

export interface ConvertHistory {
  runs: ConvertRun[];
  /** id позиции → довели ли в последний раз. */
  positions: Record<string, boolean>;
}

const KEY = 'chess-prep:convert-history';
/** Хватит последних сессий и позиций: старые упущенные победы уходят из задач. */
const RUNS_LIMIT = 20;
const POSITIONS_LIMIT = 200;

export const EMPTY_HISTORY: ConvertHistory = { runs: [], positions: {} };

const isRun = (r: unknown): r is ConvertRun =>
  typeof r === 'object' &&
  r !== null &&
  typeof (r as ConvertRun).at === 'number' &&
  Number.isInteger((r as ConvertRun).won) &&
  Number.isInteger((r as ConvertRun).total) &&
  (r as ConvertRun).total > 0 &&
  (r as ConvertRun).won >= 0 &&
  (r as ConvertRun).won <= (r as ConvertRun).total;

/** Разбор сохранённого: всё, что не похоже на историю, отбрасывается. */
export function parseHistory(raw: string | null): ConvertHistory {
  if (!raw) return EMPTY_HISTORY;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return EMPTY_HISTORY;
    const { runs, positions } = data as Partial<Record<keyof ConvertHistory, unknown>>;
    const okPositions: Record<string, boolean> = {};
    if (typeof positions === 'object' && positions !== null) {
      for (const [id, won] of Object.entries(positions)) {
        if (typeof won === 'boolean') okPositions[id] = won;
      }
    }
    return { runs: Array.isArray(runs) ? runs.filter(isRun) : [], positions: okPositions };
  } catch {
    return EMPTY_HISTORY;
  }
}

/** Итог позиции: последний результат, старые позиции — вытесняются. */
export function withPosition(h: ConvertHistory, id: string, won: boolean): ConvertHistory {
  const rest = Object.entries(h.positions).filter(([key]) => key !== id);
  return {
    ...h,
    positions: Object.fromEntries([...rest, [id, won]].slice(-POSITIONS_LIMIT)),
  };
}

export function withRun(h: ConvertHistory, run: ConvertRun): ConvertHistory {
  return { ...h, runs: [...h.runs, run].slice(-RUNS_LIMIT) };
}

/** Итог сессии рядом с прошлым: «в прошлый раз 1 из 5» и лучше ли стало. */
export function compareRuns(
  now: { won: number; total: number },
  prev: ConvertRun | undefined,
): { text: string; tone: 'better' | 'worse' | 'same' } | null {
  if (!prev) return null;
  const text = `В прошлый раз — ${prev.won} из ${prev.total}`;
  const diff = now.won / now.total - prev.won / prev.total;
  const tone = diff > 0 ? 'better' : diff < 0 ? 'worse' : 'same';
  return { text, tone };
}

export function loadHistory(): ConvertHistory {
  try {
    return parseHistory(window.localStorage.getItem(KEY));
  } catch {
    return EMPTY_HISTORY;
  }
}

export function saveHistory(h: ConvertHistory): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    // Приватный режим или переполнение: итог останется до перезагрузки.
  }
}
