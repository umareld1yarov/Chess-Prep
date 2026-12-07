// Копирует браузерную сборку Stockfish (lite, однопоточная) в public/: движок работает
// в Web Worker у пользователя и не нагружает сервер. Лицензия GPL-3.0.
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const bin = join(dirname(require.resolve('stockfish/package.json')), 'bin');
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'stockfish');
mkdirSync(out, { recursive: true });
for (const file of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  copyFileSync(join(bin, file), join(out, file));
}
