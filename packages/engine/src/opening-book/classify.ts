import { Chess } from 'chess.js';
import bookData from './book.json';
import { positionKey } from './position-key';

/** Позиция (первые 4 поля FEN) → [ECO, название] из базы lichess-org/chess-openings (CC0). */
const BOOK = bookData as unknown as Record<string, [eco: string, name: string] | undefined>;

/** Дальше этого полухода в базе позиций нет. */
const MAX_BOOK_PLY = 40;

export interface ClassifiedOpening {
  eco: string;
  /** Полное название: "Sicilian Defense: Najdorf Variation". */
  name: string;
  /** Семейство: "Sicilian Defense". */
  family: string;
  /** Вариант без семейства: "Najdorf Variation"; null — основное продолжение. */
  variation: string | null;
  /** На каком полуходе партия последний раз была «в книге». */
  ply: number;
}

export function splitOpeningName(name: string): { family: string; variation: string | null } {
  const index = name.indexOf(':');
  if (index === -1) return { family: name.trim(), variation: null };
  return { family: name.slice(0, index).trim(), variation: name.slice(index + 1).trim() };
}

/** Дебют партии нужен нескольким отчётам; ходы партии не меняются — считаем один раз. */
const cache = new WeakMap<readonly string[], ClassifiedOpening | null>();
/**
 * Партии приходят из базы новыми объектами на каждый запрос — запоминаем и по самим ходам
 * (дебют зависит только от первых MAX_BOOK_PLY), последние LINE_LIMIT линий.
 */
const byLine = new Map<string, ClassifiedOpening | null>();
const LINE_LIMIT = 5000;

/**
 * Определяет дебют по ходам: самая глубокая позиция партии, найденная в базе.
 * Поиск идёт по позиции, поэтому перестановки ходов дают тот же дебют.
 * Результат общий для вызовов с тем же массивом ходов — менять его нельзя.
 */
export function classifyOpening(
  moves: readonly string[],
  /** Уже переигранная партия (позиции после ходов) — без своего переигрывания. */
  replayed?: () => readonly { after: string }[],
): ClassifiedOpening | null {
  const hit = cache.get(moves);
  if (hit !== undefined) return hit;
  const key = moves.slice(0, MAX_BOOK_PLY).join(' ');
  const known = byLine.get(key);
  const result =
    known !== undefined ? known : replayed ? classifyPositions(replayed()) : classify(moves);
  if (known === undefined) {
    byLine.set(key, result);
    if (byLine.size > LINE_LIMIT) byLine.delete(byLine.keys().next().value as string);
  }
  cache.set(moves, result);
  return result;
}

function classifyPositions(positions: readonly { after: string }[]): ClassifiedOpening | null {
  let found: ClassifiedOpening | null = null;
  for (const [i, p] of positions.slice(0, MAX_BOOK_PLY).entries()) {
    const hit = BOOK[positionKey(p.after)];
    if (hit) found = { eco: hit[0], name: hit[1], ...splitOpeningName(hit[1]), ply: i + 1 };
  }
  return found;
}

function classify(moves: readonly string[]): ClassifiedOpening | null {
  const chess = new Chess();
  let found: ClassifiedOpening | null = null;
  for (const [i, san] of moves.slice(0, MAX_BOOK_PLY).entries()) {
    try {
      chess.move(san);
    } catch {
      break;
    }
    const hit = BOOK[positionKey(chess.fen())];
    if (hit) found = { eco: hit[0], name: hit[1], ...splitOpeningName(hit[1]), ply: i + 1 };
  }
  return found;
}
