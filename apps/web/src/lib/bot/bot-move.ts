import {
  chooseBotMove,
  phaseOf,
  winningChances,
  type BotIntent,
  type BotStyle,
} from '@chess-prep/engine';
import type { BrowserEngine } from '../analysis/browser-engine';
import type { EngineLine } from '../analysis/uci-info';

/** Сколько ходов-кандидатов считает бот: чтобы среди них нашлись и ошибки, и зевки. */
export const BOT_MULTI_PV = 24;
/** Глубина поиска бота: для силы до ~2000 хватает, и ход приходит за секунду-две. */
export const BOT_DEPTH = 9;

/** Шансы стороны, которая ходит в `fen`, по линии движка (оценка в линии — для белых). */
function chancesForMover(fen: string, line: EngineLine): number {
  const white = winningChances(
    line.mate !== undefined ? { mate: line.mate } : { cp: line.cp ?? 0 },
  );
  return fen.split(' ')[1] === 'w' ? white : -white;
}

/** Линии движка → кандидаты с потерей шансов против лучшего. */
export function candidatesFrom(fen: string, lines: readonly EngineLine[]) {
  const scored = lines
    .filter((l) => l.uci[0])
    .map((l) => ({ uci: l.uci[0] ?? '', chances: chancesForMover(fen, l) }));
  const best = Math.max(...scored.map((c) => c.chances));
  return scored.map((c) => ({ uci: c.uci, loss: best - c.chances }));
}

/** Ход бота в позиции `fen` (полуход номер `ply` с нуля); null — движок не ответил. */
export async function botMove(
  engine: BrowserEngine,
  fen: string,
  ply: number,
  style: BotStyle,
  random: () => number = Math.random,
): Promise<{ uci: string; intent: BotIntent } | null> {
  const lines = await engine.lines(fen, BOT_DEPTH);
  if (!lines || lines.length === 0) return null;
  const choice = chooseBotMove(candidatesFrom(fen, lines), style, phaseOf(fen, ply), random);
  return choice && { uci: choice.move.uci, intent: choice.intent };
}
