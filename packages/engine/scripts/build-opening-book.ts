/**
 * Собирает индекс дебютов из базы lichess-org/chess-openings (CC0):
 *   git clone https://github.com/lichess-org/chess-openings /tmp/chess-openings
 *   pnpm --filter @chess-prep/engine build:openings /tmp/chess-openings
 * Ключ — позиция (первые 4 поля FEN), поэтому перестановки ходов находят тот же дебют.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { positionKey } from '../src/opening-book/position-key';

const sourceDir = process.argv[2];
if (!sourceDir) throw new Error('Укажите папку с a.tsv … e.tsv');

const book: Record<string, [eco: string, name: string]> = {};
let skipped = 0;
for (const file of ['a', 'b', 'c', 'd', 'e']) {
  const lines = readFileSync(join(sourceDir, `${file}.tsv`), 'utf8')
    .trim()
    .split('\n')
    .slice(1);
  for (const line of lines) {
    const [eco, name, pgn] = line.split('\t');
    if (!eco || !name || !pgn) continue;
    const chess = new Chess();
    try {
      chess.loadPgn(pgn);
    } catch {
      skipped++;
      continue;
    }
    const key = positionKey(chess.fen());
    // Первое вхождение — каноническое имя позиции.
    book[key] ??= [eco, name];
  }
}

const out = join(import.meta.dirname, '../src/opening-book/book.json');
writeFileSync(out, JSON.stringify(book));
console.log(`Позиций: ${Object.keys(book).length}, пропущено: ${skipped} → ${out}`);
