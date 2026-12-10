import {
  findMistakes,
  harderStyle,
  playerColor,
  type Color,
  type PlayerAccount,
} from '@chess-prep/engine';
import { BotGame } from '@/components/drill/bot-game';
import { figurine } from '@/lib/figurine';
import { formatDate, moveLabel, TIME_CLASS_LABEL } from '@/lib/format';
import { loadGames } from '@/lib/games';
import { opponentLike } from '@/lib/replay';
import { timeControlLabel } from '@/lib/bot/clock';
import { replayClocks, replayPly } from '@/lib/replay-params';

const WAS = {
  blunder: 'зевок',
  mistake: 'ошибка',
  inaccuracy: 'неточность',
} as const;
const OPPOSITE = { white: 'black', black: 'white' } as const satisfies Record<Color, Color>;

/** Своя партия до выбранного момента → доска против бота силы того соперника. */
export async function ReplayContent({
  accounts,
  gameId,
  ply: wanted,
}: {
  accounts: PlayerAccount[];
  gameId: string;
  ply: number;
}) {
  const { games, errors } = await loadGames(accounts, AbortSignal.timeout(55_000));
  const game = games.find((g) => g.id === gameId);
  const color = game && playerColor(game, accounts);
  if (!game || !color) {
    return (
      <p className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-muted">
        {errors[0]?.message ?? 'Партия не найдена среди ваших последних партий.'}
      </p>
    );
  }
  const ply = replayPly(game, color, wanted);
  const opponent = OPPOSITE[color];
  const name = game[opponent].username;
  const { like, habits } = await opponentLike(game, opponent);
  const clocks = replayClocks(game, ply);
  const played = game.moves[ply];
  const mistake = findMistakes(game, color)?.mistakes.find((m) => m.ply === ply);
  const rating = game[opponent].rating;

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <p className="text-[15px] font-medium text-ink">
          {played ? (
            <>
              В партии — {figurine(moveLabel(ply + 1, played))}
              {mistake && `, ${WAS[mistake.kind]}`}. Найдите ход лучше и доиграйте.
            </>
          ) : (
            'Доиграйте с этой позиции.'
          )}
        </p>
        <p className="text-sm text-muted">
          Против {name}
          {rating ? ` (${rating})` : ''} · {TIME_CLASS_LABEL[game.timeClass].toLowerCase()} ·{' '}
          {formatDate(game.playedAt)}
          {clocks ? '' : ' · без часов'}
        </p>
      </div>
      <BotGame
        key={`${game.id}-${ply}`}
        myColor={color}
        opponentName={name}
        like={like}
        harder={harderStyle(like.rating)}
        habits={habits}
        {...(clocks && {
          clock: {
            options: [
              {
                value: game.timeControl,
                label: `${timeControlLabel(game.timeControl)} · как в партии`,
              },
              { value: null, label: 'Без часов' },
            ],
            initial: game.timeControl,
            start: clocks,
          },
        })}
        startMoves={game.moves.slice(0, ply)}
      />
    </div>
  );
}
