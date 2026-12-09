import { Chess } from 'chess.js';
import type { Color, Game, MoveEval } from '../game';
import { gameMemo } from '../game-memo';
import { chanceLoss, judge, START_EVAL, type MistakeKind } from './judgement';
import { existingThreat } from './ignored-threat';
import { classifyMistake, type MistakeMotif } from './motif';
import { phaseOf, type GamePhase } from './phase';

/** Неудачный ход в партии — позиция-доказательство и будущее упражнение. */
export interface Mistake {
  gameId: string;
  url: string;
  playedAt: number;
  timeClass: Game['timeClass'];
  /** Номер полухода с нуля: ход `moves[ply]`. */
  ply: number;
  /** Номер хода, как пишут в нотации (1. e4 e5 — оба ход 1). */
  moveNumber: number;
  color: Color;
  san: string;
  kind: MistakeKind;
  /** Потеря шансов на победу, 0..2. */
  loss: number;
  phase: GamePhase;
  /** Позиция перед ошибкой: из неё и решают упражнение. */
  fenBefore: string;
  evalBefore: MoveEval;
  evalAfter: MoveEval;
  /** Лучший ход в SAN, если движок его сообщил. */
  bestSan?: string;
  /** Что случилось простыми словами: оставил фигуру, пропустил вилку… */
  motif: MistakeMotif;
}

/** Сколько ходов сделал игрок в каждой фазе — знаменатель для частоты ошибок. */
export type PhaseMoves = Record<GamePhase, number>;

export interface GameMistakes {
  mistakes: Mistake[];
  movesByPhase: PhaseMoves;
}

function uciToSan(fen: string, uci: string): string | undefined {
  try {
    const promotion = uci.length > 4 ? uci[4] : undefined;
    const move = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion });
    return move.san;
  } catch {
    return undefined;
  }
}

/**
 * Разбор партии нужен почти каждому отчёту (ошибки, прогресс, время, дебюты, тренировка), а стоит
 * дорого: партия переигрывается ход за ходом. Партии не меняются, поэтому считаем один раз
 * на партию и цвет. Результат общий для всех вызовов — менять его нельзя.
 */
const cache = new WeakMap<Game, Partial<Record<Color, GameMistakes | null>>>();
/** Между запросами: партии приходят из базы новыми объектами, а разбор тот же. */
const memo = gameMemo<GameMistakes | null>();

/**
 * Ошибки игрока цветом `color` в партии с оценками движка.
 * null — у партии нет оценок (её ещё не разбирали).
 */
export function findMistakes(game: Game, color: Color): GameMistakes | null {
  const cached = cache.get(game);
  const hit = cached?.[color];
  if (hit !== undefined) return hit;
  const result = memo(game, color, () => computeMistakes(game, color));
  cache.set(game, { ...cached, [color]: result });
  return result;
}

function computeMistakes(game: Game, color: Color): GameMistakes | null {
  const evals = game.evals;
  if (!evals || evals.length === 0) return null;
  const chess = new Chess();
  const mistakes: Mistake[] = [];
  const movesByPhase: PhaseMoves = { opening: 0, middlegame: 0, endgame: 0 };
  const plies = Math.min(game.moves.length, evals.length);

  for (let ply = 0; ply < plies; ply++) {
    const mover: Color = ply % 2 === 0 ? 'white' : 'black';
    // Позиция нужна только перед ходами игрока: fen() заметно стоит на сотнях партий.
    const fenBefore = mover === color ? chess.fen() : '';
    let san: string;
    try {
      san = chess.move(game.moves[ply] ?? '').san;
    } catch {
      break; // Ходы не сходятся с правилами — дальше анализировать нечего.
    }
    if (mover !== color) continue;
    const before = ply === 0 ? START_EVAL : evals[ply - 1];
    const after = evals[ply];
    if (!before || !after) continue;

    const phase = phaseOf(fenBefore, ply);
    movesByPhase[phase] += 1;
    const loss = chanceLoss(before, after, mover);
    const kind = judge(loss);
    // Мат — лучший ход по определению. После него оценки нет (Lichess пишет пустую),
    // и без этой проверки «мат в 1 → 0,00» выглядел бы как зевок.
    if (!kind || chess.isCheckmate()) continue;
    const bestSan = after.best ? uciToSan(fenBefore, after.best) : undefined;
    // Наказание: лучший ответ соперника, а если движок его не дал — соперник сыграл верно.
    const reply = evals[ply + 1]?.best ?? game.moves[ply + 1];
    const named = classifyMistake({
      fenBefore,
      played: san,
      mover,
      before,
      after,
      ...(after.best && { best: after.best }),
      ...(reply && { reply }),
    });
    const motif = existingThreat(fenBefore, san, named) ? { ...named, ignored: true } : named;
    mistakes.push({
      gameId: game.id,
      url: game.url,
      playedAt: game.playedAt,
      timeClass: game.timeClass,
      ply,
      moveNumber: Math.floor(ply / 2) + 1,
      color: mover,
      san,
      kind,
      loss,
      phase,
      fenBefore,
      evalBefore: before,
      evalAfter: after,
      ...(bestSan && { bestSan }),
      motif,
    });
  }
  return { mistakes, movesByPhase };
}
