import { Chess } from 'chess.js';
import type { Color, Game } from '../game';
import { chanceLoss, JUDGEMENT_THRESHOLDS } from '../mistakes/judgement';
import { replayGame } from '../replay';

/** Ответ на ошибку соперника: удержали подаренное или упустили. */
export interface PunishCheck {
  /** Полуход ошибки соперника (с нуля). */
  ply: number;
  /** Ваш ответ. */
  replySan: string;
  punished: boolean;
  /** Чем надо было наказать (SAN), если упустили и движок сообщил ход. */
  bestSan?: string;
}

/** Наказали — если ответ потерял меньше, чем неточность: подарок остался при вас. */
const KEPT = JUDGEMENT_THRESHOLDS.find(([kind]) => kind === 'inaccuracy')?.[1] ?? 0.1;

function sanOf(fen: string, uci: string): string | undefined {
  try {
    const promotion = uci.length > 4 ? uci[4] : undefined;
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion }).san;
  } catch {
    return undefined;
  }
}

/**
 * Для каждой ошибки соперника (полуходы `errorPlies`) — наказал ли её ваш следующий ход.
 * Нужны оценки партии (`game.evals`). Ошибка последним ходом партии — без ответа, пропускается.
 */
export function punishChecks(
  game: Game,
  myColor: Color,
  errorPlies: readonly number[],
): PunishCheck[] {
  const evals = game.evals ?? [];
  // Ходы по правилам (до первого невозможного) с позициями — общие с разбором партии.
  const replay = replayGame(game);
  const checks: PunishCheck[] = [];
  for (const ply of errorPlies) {
    const reply = replay[ply + 1];
    const before = evals[ply];
    if (!reply || !before) continue;
    const replySan = reply.san;
    const fen = reply.before;
    const after = evals[ply + 1];
    // После мата оценки нет: мат — лучшее наказание. Иначе нет оценки — разбор оборван, не судим.
    const mate = replySan.endsWith('#');
    if (!after && !mate) continue;
    const loss = after ? chanceLoss(before, after, myColor) : 0;
    const punished = loss < KEPT;
    const bestUci = after?.best;
    const bestSan = !punished && bestUci ? sanOf(fen, bestUci) : undefined;
    checks.push({ ply, replySan, punished, ...(bestSan && { bestSan }) });
  }
  return checks;
}
