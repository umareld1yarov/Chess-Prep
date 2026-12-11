import type { PlayerAccount } from '@chess-prep/engine';

/** Отметки подготовки к сопернику в браузере: решили его ошибки, сыграли с двойником. */
const STORE = 'chess-prep:prep';
/** Подготовка — к ближайшей партии: старше недели отметка уже не про неё. */
const FRESH_MS = 7 * 24 * 60 * 60 * 1000;

export type PrepStep = 'punish' | 'game';
export type PrepMarks = Partial<Record<PrepStep, number>>;

/** Ключ соперника: его аккаунты в любом порядке и регистре — одна подготовка. */
export const prepKey = (accounts: readonly PlayerAccount[]) =>
  accounts
    .map((a) => `${a.platform}:${a.username.toLowerCase()}`)
    .sort()
    .join('|');

function readAll(): Record<string, PrepMarks> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORE) ?? '{}');
    return typeof value === 'object' && value !== null ? (value as Record<string, PrepMarks>) : {};
  } catch {
    return {};
  }
}

export function markPrep(key: string, step: PrepStep, now = Date.now()): void {
  try {
    const all = readAll();
    all[key] = { ...all[key], [step]: now };
    window.localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    // Хранилище недоступно (приватный режим) — без отметок.
  }
}

/** Свежие отметки по сопернику. */
export function readPrep(key: string, now = Date.now()): PrepMarks {
  const marks = readAll()[key] ?? {};
  const fresh: PrepMarks = {};
  for (const step of ['punish', 'game'] as const) {
    const at = marks[step];
    if (typeof at === 'number' && now - at < FRESH_MS) fresh[step] = at;
  }
  return fresh;
}
