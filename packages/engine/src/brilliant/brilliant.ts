import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { Color, Game, MoveEval, PlayerAccount, TimeClass } from '../game';
import { findMistakes, type Mistake } from '../mistakes/find-mistakes';
import { chanceLoss, START_EVAL, winningChances } from '../mistakes/judgement';
import { withoutRepeats } from '../mistakes/repeat';
import { gameMemo } from '../game-memo';
import { replayGame } from '../replay';
import { playerColor } from '../player';
import { sacrificeOf } from './sacrifice';

/** Ход почти лучший: потеря шансов меньше этого (у неточности порог 0,1). */
const NEAR_BEST = 0.05;
/** Жертва ведёт к перевесу: шансы сыгравшего после неё не меньше этого (≈ +1,7 пешки). */
const GOOD_RESULT = 0.3;
/** Перевес больше этого (сантипешки) — партия уже выиграна. */
const WON_CP = 600;
/** Упущенной считаем жертву только вместо ошибки или зевка, не неточности. */
const MISSED_MIN_LOSS = 0.2;

/** Блестящий ход: жертва материала, после которой позиция лучше. Сыгранный или упущенный. */
export interface BrilliantMove {
  gameId: string;
  url: string;
  playedAt: number;
  timeClass: TimeClass;
  ply: number;
  moveNumber: number;
  color: Color;
  /** Позиция перед ходом: в ней и надо найти жертву. */
  fenBefore: string;
  /** Жертва (SAN): сыгранная или та, что предлагал движок. */
  san: string;
  /** Для упущенной — что сыграл на самом деле. */
  playedSan?: string;
  /** Что отдано: фигура и поле, где её можно забрать. */
  piece: PieceSymbol;
  square: Square;
  /** Оценка после жертвы при лучшей игре. */
  eval: MoveEval;
  /** Жертва и продолжение движка (SAN), если оно есть; иначе только жертва. */
  line: string[];
}

const sign = (c: Color) => (c === 'white' ? 1 : -1);
/**
 * Жертва дала перевес, но позиция не была и так выиграна: при +6 и больше (без мата) отдать
 * фигуру — уже не находка, а реализация. Матовые жертвы оставляем.
 */
const goodFor = (e: MoveEval, color: Color) =>
  winningChances(e) * sign(color) >= GOOD_RESULT &&
  (e.mate !== undefined || (e.cp ?? 0) * sign(color) <= WON_CP);
/** Только оценка, без лучшего хода и линии из соседней позиции. */
/** Линия движка из позиции перед ходом, если она начинается с жертвы. */
const lineOf = (e: MoveEval, san: string): string[] => (e.line?.[0] === san ? [...e.line] : [san]);

const scoreOf = (e: MoveEval): MoveEval =>
  e.mate !== undefined ? { mate: e.mate } : { cp: e.cp ?? 0 };

function base(game: Game, ply: number, color: Color, fenBefore: string) {
  return {
    gameId: game.id,
    url: game.url,
    playedAt: game.playedAt,
    timeClass: game.timeClass,
    ply,
    moveNumber: Math.floor(ply / 2) + 1,
    color,
    fenBefore,
  };
}

/** Сыгранные жертвы: почти лучший ход, отдал материал, позиция стала хорошей. */
function playedBrilliant(game: Game, color: Color): BrilliantMove[] {
  const evals = game.evals ?? [];
  const replay = replayGame(game);
  const result: BrilliantMove[] = [];
  const plies = Math.min(replay.length, evals.length);
  for (let ply = 0; ply < plies; ply++) {
    const mover: Color = ply % 2 === 0 ? 'white' : 'black';
    const before = ply === 0 ? START_EVAL : evals[ply - 1];
    const after = evals[ply];
    if (mover !== color || !before || !after) continue;
    if (chanceLoss(before, after, mover) >= NEAR_BEST || !goodFor(after, mover)) continue;
    const played = replay[ply] as Move;
    // Жертва — взятие, шах или фигура встала под бой; иначе отдавать нечего (тот же отсев,
    // что в sacrificeOf, но доска строится только для тихих ходов).
    const forcing = Boolean(played.captured) || /[+#]/.test(played.san);
    const opponent = mover === 'white' ? 'b' : 'w';
    if (!forcing && !new Chess(played.after).isAttacked(played.to, opponent)) continue;
    const { before: fenBefore, san } = played;
    const sac = sacrificeOf(fenBefore, san);
    if (sac)
      result.push({
        ...base(game, ply, mover, fenBefore),
        san,
        piece: sac.piece,
        square: sac.square,
        eval: scoreOf(after),
        line: lineOf(after, san),
      });
  }
  return result;
}

/** Упущенная жертва: вместо ошибки движок предлагал отдать материал и получить перевес. */
export function missedSacrifice(m: Mistake): { piece: PieceSymbol; square: Square } | null {
  const best = m.evalAfter.best;
  if (!best || !m.bestSan || m.loss < MISSED_MIN_LOSS || !goodFor(m.evalBefore, m.color)) {
    return null;
  }
  const sac = sacrificeOf(m.fenBefore, best);
  return sac && { piece: sac.piece, square: sac.square };
}

type GameBrilliant = Pick<BrilliantReport, 'played' | 'missed'>;

/** Сыгранные и упущенные жертвы одной партии; запоминаются между запросами. */
const memo = gameMemo<GameBrilliant>();

function gameBrilliant(game: Game, color: Color, mistakes: readonly Mistake[]): GameBrilliant {
  const missed: BrilliantMove[] = [];
  // Та же жертва, упущенная и следующим ходом, — одна идея: показываем первый раз.
  const sacrifices = withoutRepeats(
    mistakes.flatMap((m) => {
      const sac = missedSacrifice(m);
      return sac ? [{ m, sac }] : [];
    }),
    (x) => x.m,
  );
  for (const { m, sac } of sacrifices) {
    if (!m.bestSan) continue;
    missed.push({
      ...base(game, m.ply, m.color, m.fenBefore),
      san: m.bestSan,
      playedSan: m.san,
      ...sac,
      eval: scoreOf(m.evalBefore),
      line: lineOf(m.evalAfter, m.bestSan),
    });
  }
  return { played: playedBrilliant(game, color), missed };
}

export interface BrilliantReport {
  analyzedGames: number;
  /** Свои блестящие ходы, свежие первыми. */
  played: BrilliantMove[];
  /** Упущенные жертвы, свежие первыми. */
  missed: BrilliantMove[];
}

/** Блестящие и упущенные жертвы игрока во всех разобранных партиях. */
export function analyzeBrilliant(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): BrilliantReport {
  const report: BrilliantReport = { analyzedGames: 0, played: [], missed: [] };
  const sorted = [...games].sort((a, b) => b.playedAt - a.playedAt);
  for (const game of sorted) {
    const color = playerColor(game, accounts);
    const found = color && findMistakes(game, color);
    if (!color || !found) continue;
    report.analyzedGames += 1;
    const { played, missed } = memo(game, color, () => gameBrilliant(game, color, found.mistakes));
    report.played.push(...played);
    report.missed.push(...missed);
  }
  return report;
}
