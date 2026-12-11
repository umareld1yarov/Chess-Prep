import {
  analyzeMatchup,
  analyzeRepertoire,
  analyzeTilt,
  giftStats,
  punishPositions,
  type MatchupSection,
  type MotifGroup,
  type PlayerAccount,
  type RepertoireReport,
  type TiltReport,
} from '@chess-prep/engine';
import type { AccountError } from '@chess-prep/game-sources';
import { loadGames } from './games';
import {
  accountsToQuery,
  parseQuery,
  type ParsedQuery,
  type QueryParams,
  type ReportQuery,
} from './load-report';

/** Поля формы «вы» идут с этим префиксом, поля соперника — без него. */
export const ME_PREFIX = 'me_';

export interface MatchupQuery {
  me?: ReportQuery;
  opponent?: ReportQuery;
}

export type ParsedMatchupQuery =
  | { kind: 'empty'; query?: MatchupQuery }
  | { kind: 'invalid'; message: string; query: MatchupQuery }
  | { kind: 'ok'; me: PlayerAccount[]; opponent: PlayerAccount[]; query: MatchupQuery };

/**
 * Разбирает ?me_lichess=…&me_chesscom=…&lichess=…&chesscom=…. Нужны оба игрока.
 * Свои ники можно не вводить: тогда берутся сохранённые аккаунты (`savedMe`).
 */
export function parseMatchupQuery(
  params: QueryParams,
  savedMe: readonly PlayerAccount[] = [],
): ParsedMatchupQuery {
  const typed = parseQuery(params, ME_PREFIX);
  const me: ParsedQuery =
    typed.kind === 'empty' && savedMe.length > 0
      ? { kind: 'ok', accounts: [...savedMe], query: accountsToQuery(savedMe) }
      : typed;
  const opponent = parseQuery(params, '');
  const query: MatchupQuery = {
    ...(me.kind !== 'empty' && { me: me.query }),
    ...(opponent.kind !== 'empty' && { opponent: opponent.query }),
  };
  // Ничего не введено: форма пустая, но свои сохранённые ники уже подставлены.
  if (typed.kind === 'empty' && opponent.kind === 'empty') {
    return me.kind === 'ok' ? { kind: 'empty', query } : { kind: 'empty' };
  }
  if (me.kind === 'invalid') return { kind: 'invalid', message: `Вы: ${me.message}`, query };
  if (opponent.kind === 'invalid') {
    return { kind: 'invalid', message: `Соперник: ${opponent.message}`, query };
  }
  if (me.kind === 'empty') return { kind: 'invalid', message: 'Укажите свой ник', query };
  if (opponent.kind === 'empty') {
    // Пришли по ссылке со своим ником (меню, «Глазами соперника»): полей соперника в адресе
    // нет — форма без ошибки. Отправили форму с пустым соперником — подсказываем.
    const submitted = 'lichess' in params || 'chesscom' in params;
    return submitted
      ? { kind: 'invalid', message: 'Укажите ник соперника', query }
      : { kind: 'empty', query };
  }
  return { kind: 'ok', me: me.accounts, opponent: opponent.accounts, query };
}

type GiftStats = ReturnType<typeof giftStats>;

export interface LoadedMatchup {
  me: RepertoireReport;
  opponent: RepertoireReport;
  opponentTilt: TiltReport;
  /** Как он наказывает чужие ошибки и как вы — для карточки «Наказывает ли он ошибки». */
  gifts: { opponent: GiftStats; me: GiftStats };
  sections: MatchupSection[];
  /** «Накажите его ошибки»: сколько позиций соберётся и его главная привычка. */
  punish: { count: number; habit: MotifGroup | null };
  /** Его партии: всего и разобранных — для кнопки «Разобрать». */
  opponentGames: { total: number; analyzed: number };
  errors: AccountError[];
}

/**
 * Скачивает партии обоих игроков и сводит их репертуары.
 * Игроков качаем по очереди: Lichess просит не больше одной выгрузки за раз.
 */
export async function loadMatchup(
  me: PlayerAccount[],
  opponent: PlayerAccount[],
): Promise<LoadedMatchup> {
  const signal = AbortSignal.timeout(55_000);
  const mine = await loadGames(me, signal);
  const theirs = await loadGames(opponent, signal);
  const now = Date.now();

  const myReport = analyzeRepertoire(mine.games, me, { now });
  const opponentReport = analyzeRepertoire(theirs.games, opponent, { now });
  const punish = punishPositions(theirs.games, opponent);
  const opponentGifts = giftStats(theirs.games, opponent);
  return {
    me: myReport,
    opponent: opponentReport,
    opponentTilt: analyzeTilt(theirs.games, opponent, now),
    gifts: { opponent: opponentGifts, me: giftStats(mine.games, me) },
    sections: analyzeMatchup(myReport, opponentReport),
    punish: { count: punish.positions.length, habit: punish.habit },
    opponentGames: { total: theirs.games.length, analyzed: opponentGifts.games },
    errors: [...mine.errors, ...theirs.errors],
  };
}
