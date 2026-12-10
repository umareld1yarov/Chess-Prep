import { Chess } from 'chess.js';
import type { OpeningLinePly as LinePly } from '@chess-prep/engine';
import { KIND_LABEL } from '@/components/report/mistake-row';
import { figurine } from '@/lib/figurine';
import { moveLabel } from '@/lib/format';
import { EngineBest } from './engine-best';

/** Позиция перед ходом линии с номером `ply`. */
function fenBefore(line: readonly LinePly[], ply: number): string {
  const chess = new Chess();
  for (const p of line.slice(0, ply)) chess.move(p.san);
  return chess.fen();
}

/** Что поменять в обычной линии: свои привычные ходы, которые движок часто считает неудачными. */
export function WeakMovesNote({ line }: { line: readonly LinePly[] }) {
  const weak = line.flatMap((p, ply) => (p.weak ? [{ p, w: p.weak, ply }] : []));
  if (weak.length === 0) return null;
  // Stockfish в браузере один — считаем только первую позицию без хода движка.
  const firstUnknown = weak.find(({ w }) => !w.best)?.ply;
  return (
    <div className="grid gap-1.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm">
      <p className="font-semibold text-stone-900">Что поменять в вашей линии</p>
      <ul className="grid gap-1">
        {weak.map(({ p, w, ply }) => (
          <li key={ply} className="text-stone-800">
            <span className="font-semibold text-loss">{figurine(moveLabel(ply + 1, p.san))}</span> —
            слабее лучшего хода в {w.times} из {w.analyzed} разобранных партий
            {w.worst && ` (худший случай — ${KIND_LABEL[w.worst]})`}.
            {!w.best && ply === firstUnknown && <EngineBest fen={fenBefore(line, ply)} />}
            {w.best && (
              <>
                {' '}
                Движок чаще предлагал{' '}
                <span className="font-semibold text-win">{figurine(w.best)}</span>.
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Подпись хода линии на доске: чей он, как часто, и — для слабого — что лучше. */
export function lineComment(p: LinePly, total: number): string {
  const of = `из ${total} ${total % 10 === 1 && total % 100 !== 11 ? 'партии' : 'партий'}`;
  if (!p.mine) return `так соперники играют чаще всего — в ${p.games} ${of}.`;
  const base = `ваш обычный ход — в ${p.games} ${of}.`;
  if (!p.weak) return base;
  return `${base} Но в ${p.weak.times} из ${p.weak.analyzed} разобранных партий движок считал его слабее лучшего${p.weak.best ? ` — лучше ${figurine(p.weak.best)}` : ''}.`;
}
