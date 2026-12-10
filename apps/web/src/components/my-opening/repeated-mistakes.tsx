import type { RepeatedMistake } from '@chess-prep/engine';
import { StaticBoard } from '@/components/analysis/static-board';
import { KIND_LABEL } from '@/components/report/mistake-row';
import { sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurine, figurineText } from '@/lib/figurine';
import { plural } from '@/lib/format';
import { motifSentence } from '@/lib/motif-text';

const arrow = (uci: string, color: string) => ({
  startSquare: uci.slice(0, 2),
  endSquare: uci.slice(2, 4),
  color,
});

/** «в 1 партии», «в 3 партиях». */
const inGames = (n: number) => `в ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'партии' : 'партиях'}`;

/** Одна и та же ошибка в той же позиции: доска, сколько раз и что было лучше. */
export function RepeatedMistakes({ repeated }: { repeated: readonly RepeatedMistake[] }) {
  return (
    <ul className="grid gap-4">
      {repeated.map(({ latest: m, times, reached, moves }) => {
        const played = sanToUci(m.fenBefore, m.san);
        const best = m.evalAfter.best;
        const what = motifSentence(m.motif, m.san);
        const move = `${m.moveNumber}${m.color === 'white' ? '.' : '…'} ${m.san}`;
        return (
          <li
            key={`${m.gameId}-${m.ply}`}
            className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)] items-start gap-4"
          >
            <StaticBoard
              id={`repeat-${m.gameId}-${m.ply}`.replace(/[^A-Za-z0-9-]/g, '-')}
              fen={m.fenBefore}
              orientation={m.color}
              coordinates={false}
              arrows={[
                ...(best ? [arrow(best, ARROW_BEST)] : []),
                ...(played && played !== best ? [arrow(played, ARROW_PLAYED)] : []),
              ]}
            />
            <div className="grid gap-1.5 text-sm">
              <p className="text-[15px] text-stone-800">
                Эта позиция была у вас {inGames(reached)}, и {times}{' '}
                {plural(times, ['раз', 'раза', 'раз'])}{' '}
                {moves.length === 1 ? (
                  <>
                    вы сыграли <span className="font-semibold text-loss">{figurine(move)}</span> —{' '}
                    {KIND_LABEL[m.kind]}.
                  </>
                ) : (
                  <>
                    вы здесь ошиблись:{' '}
                    <span className="font-semibold text-loss">
                      {moves.map((san) => figurine(san)).join(', ')}
                    </span>
                    .
                  </>
                )}
              </p>
              {m.bestSan && (
                <p>
                  {moves.length > 1 && 'В последний раз — красная стрелка. '}Лучше{' '}
                  <span className="font-semibold text-win">{figurine(m.bestSan)}</span> (зелёная
                  стрелка).
                </p>
              )}
              {what && <p className="text-stone-600">{figurineText(what)}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
