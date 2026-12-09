import {
  chooseBotMove,
  classifyMistake,
  phaseOf,
  winningChances,
  type BotIntent,
  type BotStyle,
  type MotifOf,
  type MotifType,
} from '@chess-prep/engine';
import type { BrowserEngine } from '../analysis/browser-engine';
import { uciToSanLine, type EngineLine } from '../analysis/uci-info';

/** Сколько ходов-кандидатов считает бот: чтобы среди них нашлись и ошибки, и зевки. */
export const BOT_MULTI_PV = 24;
/** Глубина поиска бота: для силы до ~2000 хватает, и ход приходит за секунду-две. */
export const BOT_DEPTH = 9;

const evalOf = (line: EngineLine) =>
  line.mate !== undefined ? { mate: line.mate } : { cp: line.cp ?? 0 };

/** Шансы стороны, которая ходит в `fen`, по линии движка (оценка в линии — для белых). */
function chancesForMover(fen: string, line: EngineLine): number {
  const white = winningChances(evalOf(line));
  return fen.split(' ')[1] === 'w' ? white : -white;
}

/** Мат считаем как огромный перевес в пешках, чтобы его упустить было дорого. */
const MATE_CP = 2000;

/** Оценка в сантипешках для стороны, которая ходит. */
function cpForMover(fen: string, line: EngineLine): number {
  const white = line.mate !== undefined ? Math.sign(line.mate || 1) * MATE_CP : (line.cp ?? 0);
  return fen.split(' ')[1] === 'w' ? white : -white;
}

/** Линии движка → кандидаты с потерей шансов и пешек против лучшего. */
export function candidatesFrom(fen: string, lines: readonly EngineLine[]) {
  const scored = lines
    .filter((l) => l.uci[0])
    .map((l) => ({
      uci: l.uci[0] ?? '',
      chances: chancesForMover(fen, l),
      cp: cpForMover(fen, l),
    }));
  const best = Math.max(...scored.map((c) => c.chances));
  const bestCp = Math.max(...scored.map((c) => c.cp));
  return scored.map((c) => ({
    uci: c.uci,
    loss: best - c.chances,
    pawnLoss: Math.max(0, bestCp - c.cp) / 100,
  }));
}

/**
 * Вид ошибки кандидата — тем же разбором, что ошибки в партиях: ход, лучший ход
 * и ответ соперника из линии движка.
 */
export function motifOfLines(fen: string, lines: readonly EngineLine[]): MotifOf {
  const best = [...lines].sort((a, b) => a.multipv - b.multipv)[0];
  const byUci = new Map(lines.map((l) => [l.uci[0], l]));
  const mover = fen.split(' ')[1] === 'w' ? 'white' : 'black';
  return (candidate) => {
    const line = byUci.get(candidate.uci);
    const played = uciToSanLine(fen, [candidate.uci], 1)[0];
    if (!line || !best || !played) return 'other';
    const bestMove = best.uci[0];
    const reply = line.uci[1];
    return classifyMistake({
      fenBefore: fen,
      played,
      mover,
      before: evalOf(best),
      after: evalOf(line),
      ...(bestMove && { best: bestMove }),
      ...(reply && { reply }),
    }).type;
  };
}

export interface BotMove {
  uci: string;
  intent: BotIntent;
  /** Для ошибки и зевка — какого вида. */
  motif?: MotifType;
}

/** Ход бота в позиции `fen` (полуход номер `ply` с нуля); null — движок не ответил. */
export async function botMove(
  engine: BrowserEngine,
  fen: string,
  ply: number,
  style: BotStyle,
  random: () => number = Math.random,
): Promise<BotMove | null> {
  const lines = await engine.lines(fen, BOT_DEPTH);
  if (!lines || lines.length === 0) return null;
  const choice = chooseBotMove(
    candidatesFrom(fen, lines),
    style,
    phaseOf(fen, ply),
    random,
    motifOfLines(fen, lines),
  );
  return (
    choice && {
      uci: choice.move.uci,
      intent: choice.intent,
      ...(choice.motif && { motif: choice.motif }),
    }
  );
}
