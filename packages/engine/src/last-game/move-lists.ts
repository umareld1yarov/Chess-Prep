import type { Color, Game } from '../game';
import { findMistakes, type Mistake } from '../mistakes/find-mistakes';
import { punishChecks } from '../opponent-bot/punish';
import { fenAfter, type KeyMoment } from './key-moments';

/** Все ваши ошибки и все подарки соперника партии — по ходу партии. */
export interface GameMoveLists {
  /** Ваши ошибки и зевки (как в счёте «5 зевков и 2 ошибки»). */
  mine: KeyMoment[];
  /** Ошибки соперника: наказали (`punished`) или упустили (`missed-punish`, ваш ответ). */
  gifts: KeyMoment[];
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');
const serious = (m: Mistake) => m.kind !== 'inaccuracy';
/** Движок на другой глубине советует тот же ход — шум, а не ошибка. */
const real = (m: Mistake) => m.bestSan !== m.san;
const byPly = (a: KeyMoment, b: KeyMoment) => a.ply - b.ply;

/**
 * Списки за плашками «У вас: …» и «Наказали его ошибки: 3 из 8» — те же правила, что у счёта:
 * серьёзные ошибки без шума. null — партия не разобрана.
 */
export function gameMoveLists(game: Game, color: Color): GameMoveLists | null {
  const mine = findMistakes(game, color);
  const theirs = findMistakes(game, opposite(color));
  if (!mine || !theirs) return null;
  const theirErrors = theirs.mistakes.filter((m) => serious(m) && real(m));
  const his = new Map(theirErrors.map((m) => [m.ply, m]));
  const replies = new Map(mine.mistakes.filter(real).map((m) => [m.ply, m]));

  const own = mine.mistakes
    .filter((m) => serious(m) && real(m))
    .map((m): KeyMoment => {
      const opponentError = his.get(m.ply - 1);
      return {
        kind: opponentError ? 'missed-punish' : 'my-error',
        mistake: m,
        ...(opponentError && { opponentError }),
        fen: m.fenBefore,
        ply: m.ply,
      };
    });

  const gifts = punishChecks(
    game,
    color,
    theirErrors.map((m) => m.ply),
  ).flatMap((c): KeyMoment[] => {
    const error = his.get(c.ply);
    if (!error) return [];
    if (c.punished) {
      return [
        {
          kind: 'punished',
          mistake: error,
          replySan: c.replySan,
          fen: fenAfter(error),
          ply: c.ply + 1,
        },
      ];
    }
    // Упустили — значит, ответ потерял не меньше неточности: он есть среди ваших ошибок.
    const reply = replies.get(c.ply + 1);
    return reply
      ? [
          {
            kind: 'missed-punish',
            mistake: reply,
            opponentError: error,
            fen: reply.fenBefore,
            ply: reply.ply,
          },
        ]
      : [];
  });
  return { mine: own.sort(byPly), gifts: gifts.sort(byPly) };
}
