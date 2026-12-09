import type { BotStyle } from '@chess-prep/engine';
import { botErrors, type GamePly } from '@/lib/bot/game';
import { figurine } from '@/lib/figurine';
import { moveLabel } from '@/lib/format';
import { MOTIF_HEADLINE } from '@/lib/motif-text';

/** Доля вида среди его ошибок, с которой это «его привычка». */
const HABIT_SHARE = 0.2;

/** После партии: где бот ошибся и какие из ошибок — его привычные. */
export function BotErrors({ history, like }: { history: GamePly[]; like: BotStyle }) {
  const errors = botErrors(history);
  if (errors.length === 0) {
    return <p className="text-sm text-muted">Всерьёз он в этой партии не ошибся.</p>;
  }
  return (
    <div className="grid gap-1.5">
      <p className="text-sm text-muted">Его ошибки в этой партии</p>
      <ul className="grid gap-1 text-sm">
        {errors.map(({ ply, index }) => {
          const habit =
            ply.motif && ply.motif !== 'other' && (like.motifs?.[ply.motif] ?? 0) >= HABIT_SHARE;
          return (
            <li key={index} className="flex flex-wrap gap-x-2">
              <span className="font-semibold">{figurine(moveLabel(index + 1, ply.san))}</span>
              <span className={ply.intent === 'blunder' ? 'text-loss' : 'text-amber-700'}>
                {ply.intent === 'blunder' ? 'зевок' : 'ошибка'}
              </span>
              {ply.motif && ply.motif !== 'other' && (
                <span className="text-muted">
                  {MOTIF_HEADLINE[ply.motif].toLowerCase()}
                  {habit && ' — его привычка'}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
