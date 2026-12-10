import {
  analyzeMissedWins,
  convertTasks,
  harderStyle,
  type Color,
  type PlayerAccount,
} from '@chess-prep/engine';
import { advantage, formatDate, moveLabel } from '@/lib/format';
import { figurine } from '@/lib/figurine';
import { loadGames } from '@/lib/games';
import { opponentLike } from '@/lib/replay';
import { ConvertSession, type ConvertItem } from './convert-session';

const OPPOSITE = { white: 'black', black: 'white' } as const satisfies Record<Color, Color>;
const ENDED = { draw: 'ничьей', loss: 'поражением' } as const;

/** Упущенные победы → позиции перед ходом, с которого ушёл перевес, и бот силы того соперника. */
export async function ConvertContent({
  accounts,
  back,
}: {
  accounts: PlayerAccount[];
  back: string;
}) {
  const { games, errors } = await loadGames(accounts, AbortSignal.timeout(55_000));
  const tasks = convertTasks(analyzeMissedWins(games, accounts));
  const byId = new Map(games.map((g) => [g.id, g]));
  const items = (
    await Promise.all(
      tasks.map(async (t): Promise<ConvertItem | null> => {
        const game = byId.get(t.gameId);
        if (!game) return null;
        const opponent = OPPOSITE[t.color];
        const { like, habits } = await opponentLike(game, opponent);
        const rating = game[opponent].rating;
        return {
          id: `${t.gameId}-${t.ply}`,
          color: t.color,
          startMoves: game.moves.slice(0, t.ply),
          opponentName: game[opponent].username,
          like,
          harder: harderStyle(like.rating),
          habits,
          url: t.url,
          intro:
            `Партия против ${game[opponent].username}${rating ? ` (${rating})` : ''}, ` +
            `${formatDate(t.playedAt)} Здесь у вас был ${t.eval.mate !== undefined ? '' : 'перевес '}${advantage(t.eval, t.color)}. ` +
            `В партии вы сыграли ${figurine(moveLabel(t.ply + 1, t.playedSan))}, перевес ушёл, ` +
            `и партия кончилась ${ENDED[t.result]}.`,
        };
      }),
    )
  ).filter((i): i is ConvertItem => i !== null);

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-stone-200 bg-sheet p-5 text-sm text-muted">
        {errors[0]?.message ??
          'Упущенных побед среди разобранных партий нет — или Stockfish их ещё не разобрал. Откройте «Мою игру»: разбор начнётся сам.'}
      </p>
    );
  }
  return <ConvertSession items={items} back={back} />;
}
