import type { BookMove } from '@chess-prep/engine';
import { figurine } from '@/lib/figurine';
import { gamesLabel, percent } from '@/lib/format';
import { bestForMe, isGoodForMe, MIN_GAMES_FOR_VERDICT } from '@/lib/drill-line';
import { cn } from '@/lib/utils';

const MAX_ROWS = 5;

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
                {m === best && isGoodForMe(m) && (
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
