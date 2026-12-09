import { Chess } from 'chess.js';
import type { Color, Game, PlayerAccount, TimeClass } from '../game';
import { missedSacrifice } from '../brilliant/brilliant';
import { gameMemo } from '../game-memo';
import { isWinning } from '../missed-wins/missed-wins';
import { findMistakes } from '../mistakes/find-mistakes';
import type { MistakeKind } from '../mistakes/judgement';
import type { MistakeMotif } from '../mistakes/motif';
import type { GamePhase } from '../mistakes/phase';
import { classifyOpening } from '../opening-book/classify';
import { playerColor } from '../player';
import { clockMoves } from '../time/clock-moves';
import { ideaOf, threatOf, type OpponentIdea, type Threat } from './threat';

/** Позиция для тренировки: момент из партии игрока, где он ошибся. */
export interface TrainingPosition {
  /** Стабильный id: «платформа:партия:полуход» — по нему хранится прогресс повторения. */
  id: string;
  /** Позиция перед ошибкой; ходит игрок. */
  fen: string;
  color: Color;
  moveNumber: number;
  /** Что сыграл в партии. */
  playedSan: string;
  /** Что предлагал движок. */
  bestSan: string;
  bestUci: string;
  /** Продолжение после лучшего хода (SAN, начиная с него), проверенное по правилам. */
  line: string[];
  kind: Exclude<MistakeKind, 'inaccuracy'>;
  phase: GamePhase;
  /** Потеря шансов, 0..2: чем больше, тем важнее позиция. */
  loss: number;
  url: string;
  playedAt: number;
  timeClass: TimeClass;
  /** Сколько было на часах перед ошибкой, секунды; null — партия без часов. */
  clock: number | null;
  /** Ошибка сделана в цейтноте. */
  timeTrouble: boolean;
  /** Семейство дебюта партии (английское название из базы); null — не определён. */
  opening: string | null;
  /** Что случилось в партии простыми словами: оставил фигуру, пропустил вилку… */
  motif: MistakeMotif;
  /** Ошибка в выигранной позиции (+3 и больше): перевес начал уходить. */
  winning: boolean;
  /** Лучший ход здесь — жертва материала, которую игрок упустил. */
  sacrifice: boolean;
  /** Чем соперник мог наказать ход из партии — для режима «Проверка перед ходом». */
  threat?: Threat;
  /** Угроза соперника, бывшая до хода, — для режима «Что хочет соперник?». */
  idea?: OpponentIdea;
  /** Соперник только что всерьёз ошибся (его ход), а вы не наказали — «Подарки соперника». */
  gift?: { san: string };
  /** Последний ход соперника перед позицией (UCI) — подсветка на доске; нет у первого хода. */
  lastMove?: string;
}

/** Сколько полуходов продолжения показываем. */
const MAX_LINE = 10;

/**
 * Продолжение из оценки движка, обрезанное на первом невозможном ходе. Линия должна начинаться
 * с лучшего хода — иначе это не та линия, показываем только сам ход.
 */
export function legalLine(fen: string, bestSan: string, line: readonly string[] = []): string[] {
  if (line[0] !== bestSan) return [bestSan];
  const chess = new Chess(fen);
  const legal: string[] = [];
  for (const san of line.slice(0, MAX_LINE)) {
    try {
      legal.push(chess.move(san).san);
    } catch {
      break;
    }
  }
  return legal.length > 0 ? legal : [bestSan];
}

/** Ходы партии в UCI (до первого невозможного) — для подсветки последнего хода. */
function uciMoves(moves: readonly string[]): string[] {
  const chess = new Chess();
  const result: string[] = [];
  for (const san of moves) {
    try {
      result.push(chess.move(san).lan);
    } catch {
      break;
    }
  }
  return result;
}

/** Первые четыре поля FEN: одна и та же позиция из разных партий — одно упражнение. */
const positionKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/** Позиции одной партии (угрозы, жертвы, линии — дорого); запоминаются между запросами. */
const memo = gameMemo<TrainingPosition[]>();

function gamePositions(game: Game, color: Color): TrainingPosition[] {
  const result: TrainingPosition[] = [];
  const mistakes = findMistakes(game, color)?.mistakes ?? [];
  const opening = mistakes.length > 0 ? (classifyOpening(game.moves)?.family ?? null) : null;
  const clocks = new Map((clockMoves(game, color) ?? []).map((c) => [c.ply, c]));
  // Серьёзные ошибки соперника (без шума «лучший = сыгранный»): ваш ход сразу после — подарок.
  let lans: string[] | undefined;
  const gifts = new Map(
    (findMistakes(game, color === 'white' ? 'black' : 'white')?.mistakes ?? [])
      .filter((o) => o.kind !== 'inaccuracy' && o.bestSan !== o.san)
      .map((o) => [o.ply, o.san]),
  );
  for (const m of mistakes) {
    const bestUci = m.evalAfter.best;
    if (m.kind === 'inaccuracy' || !m.bestSan || !bestUci) continue;
    const threat = threatOf(m.fenBefore, m.san, m.motif);
    const idea = ideaOf(game.moves, m.ply, m.fenBefore, m.san, m.motif);
    const giftSan = gifts.get(m.ply - 1);
    const lastMove = m.ply > 0 ? (lans ??= uciMoves(game.moves))[m.ply - 1] : undefined;
    result.push({
      id: `${game.platform}:${game.id}:${m.ply}`,
      fen: m.fenBefore,
      color,
      moveNumber: m.moveNumber,
      playedSan: m.san,
      bestSan: m.bestSan,
      bestUci,
      line: legalLine(m.fenBefore, m.bestSan, m.evalAfter.line),
      kind: m.kind,
      phase: m.phase,
      loss: m.loss,
      url: m.url,
      playedAt: m.playedAt,
      timeClass: m.timeClass,
      opening,
      clock: clocks.get(m.ply)?.before ?? null,
      timeTrouble: clocks.get(m.ply)?.inTrouble ?? false,
      motif: m.motif,
      winning: isWinning(m.evalBefore, color),
      sacrifice: missedSacrifice(m) !== null,
      ...(threat && { threat }),
      ...(idea && { idea }),
      ...(giftSan && { gift: { san: giftSan } }),
      ...(lastMove && { lastMove }),
    });
  }
  return result;
}

/**
 * Ошибки и зевки игрока, для которых движок знает лучший ход, — свежие первыми.
 * Неточности не берём: в них часто несколько равноценных ходов.
 */
export function trainingPositions(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): TrainingPosition[] {
  const seen = new Set<string>();
  const result: TrainingPosition[] = [];
  const sorted = [...games].sort((a, b) => b.playedAt - a.playedAt);
  for (const game of sorted) {
    const color = playerColor(game, accounts);
    if (!color) continue;
    for (const p of memo(game, color, () => gamePositions(game, color))) {
      // Одна и та же позиция из разных партий — один раз, из самой свежей.
      const key = positionKey(p.fen);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(p);
    }
  }
  return result;
}
