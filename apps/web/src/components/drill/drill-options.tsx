import type { BookMove } from '@chess-prep/engine';
import { figurine } from '@/lib/figurine';
import { gamesLabel, percent } from '@/lib/format';
import { cn } from '@/lib/utils';

const MAX_ROWS = 5;
/** Меньше партий — по очкам соперника вывода не делаем. */
const MIN_GAMES_FOR_VERDICT = 3;
/** «Выгоднее» — только если соперник набирает заметно меньше половины. */
const GOOD_FOR_ME = 0.4;

/** Ход, после которого соперник набирает меньше всего (среди сыгранных хотя бы 3 раза). */
function bestForMe(options: readonly BookMove[]): BookMove | undefined {
  return options
    .filter((m) => m.games >= MIN_GAMES_FOR_VERDICT)
    .sort((a, b) => a.score - b.score)[0];
}

/** Ваш ход: как против соперника играли в этой позиции и сколько он набирал. Щелчок — сыграть. */
export function DrillOptions({
  options,
  opponentName,
  onPlay,
}: {
  options: BookMove[];
  opponentName: string;
  onPlay: (san: string) => void;
}) {
  if (options.length === 0) {
    return (
      <p className="text-sm text-muted">
        Против {opponentName} здесь ещё не играли: любой ход выведет его из знакомых партий.
      </p>
    );
  }
  const best = bestForMe(options);
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted">Как против него играли здесь</p>
      <ul className="grid gap-1">
        {options.slice(0, MAX_ROWS).map((m) => {
          const reliable = m.games >= MIN_GAMES_FOR_VERDICT;
          return (
            <li key={m.san}>
              <button
                onClick={() => onPlay(m.san)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-stone-100"
              >
                <span className="w-14 font-semibold">{figurine(m.san)}</span>
                <span className="text-muted">{gamesLabel(m.games)}</span>
                <span
                  className={cn(
                    'ml-auto',
                    reliable && m.score <= 0.35 && 'text-win',
                    reliable && m.score >= 0.65 && 'text-loss',
                  )}
                >
                  он набрал {percent(m.score)}
                </span>
                {m === best && m.score <= GOOD_FOR_ME && (
                  <span className="rounded bg-felt-soft px-1.5 py-0.5 text-xs text-felt">
                    выгоднее
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
