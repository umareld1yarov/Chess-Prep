import { Chess } from 'chess.js';
import type { Color, Game, MoveEval } from '../game';
import { chanceLoss, judge, START_EVAL, type MistakeKind } from '../mistakes/judgement';
import { classifyOpening } from '../opening-book/classify';
import { replayGame } from '../replay';
import type { OpeningGame } from './games';
import type { LinePly, WeakMove } from './typical-line';

/**
 * Привычный ход слабый, если в разобранных партиях он в среднем теряет столько шансов (0..2):
 * половина неточности. Одна такая потеря незаметна, но это ход, который играется каждую партию.
 */
const WEAK_MEAN_LOSS = 0.05;
/** Партия «засчитывает» ход слабым с такой потери. */
const WEAK_GAME_LOSS = 0.03;
const WEAK_MIN_GAMES = 2;
const SEVERITY: Record<MistakeKind, number> = { inaccuracy: 0, mistake: 1, blunder: 2 };

interface Judged {
  loss: number;
  best: string | null;
}

/** Лучший ход движка в SAN: из UCI, иначе первый ход его линии; проверяется chess.js. */
function bestSan(fen: string, e: MoveEval): string | null {
  const uci = e.best;
  try {
    if (uci) {
      return new Chess(fen).move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci[4] ? { promotion: uci[4] } : {}),
      }).san;
    }
    const first = e.line?.[0];
    return first ? new Chess(fen).move(first).san : null;
  } catch {
    return null;
  }
}

/** Потеря шансов ходом `ply` и лучший ход движка; null — у партии нет оценок этого хода. */
function judgeMove(game: Game, ply: number, color: Color): Judged | null {
  const before = ply === 0 ? START_EVAL : game.evals?.[ply - 1];
  const after = game.evals?.[ply];
  if (!before || !after) return null;
  const fen = replayGame(game)[ply]?.before;
  return { loss: chanceLoss(before, after, color), best: fen ? bestSan(fen, after) : null };
}

/**
 * Отмечает в обычной линии свои ходы, которые в разобранных партиях в среднем теряют заметно
 * больше лучшего: «ваш обычный 3…h6 — в 5 из 6 партий слабее, движок предлагал ♘f6».
 */
/**
 * Полуход, которым линия попадает в свой дебют: 2…d6 — это и есть защита Филидора. Ходы до него
 * включительно — выбор дебюта, а не привычка внутри него.
 */
function choiceEnd(line: readonly LinePly[]): number {
  const sans = line.map((p) => p.san);
  const family = classifyOpening(sans)?.family;
  if (!family) return 1;
  const at = sans.findIndex((_, i) => classifyOpening(sans.slice(0, i + 1))?.family === family);
  return Math.max(1, at);
}

export function markWeakMoves(line: readonly LinePly[], games: readonly OpeningGame[]): LinePly[] {
  let following = games;
  const choice = choiceEnd(line);
  return line.map((p, ply) => {
    following = following.filter((g) => g.game.moves[ply] === p.san);
    // Первый свой ход (1.b3, 1…c5) и ход, задающий дебют (2…d6 в Филидоре), — выбор, не привычка.
    if (!p.mine || ply <= choice) return p;
    const judged = following.flatMap((g) => judgeMove(g.game, ply, g.color) ?? []);
    if (judged.length < WEAK_MIN_GAMES) return p;
    const mean = judged.reduce((s, j) => s + j.loss, 0) / judged.length;
    const losing = judged.filter((j) => j.loss >= WEAK_GAME_LOSS && j.best !== p.san);
    if (mean < WEAK_MEAN_LOSS || losing.length * 2 < judged.length) return p;
    const best = new Map<string, number>();
    for (const j of losing) if (j.best) best.set(j.best, (best.get(j.best) ?? 0) + 1);
    const worst = losing.reduce<MistakeKind | null>((w, j) => {
      const k = judge(j.loss);
      return k && (!w || SEVERITY[k] > SEVERITY[w]) ? k : w;
    }, null);
    const weak: WeakMove = {
      times: losing.length,
      analyzed: judged.length,
      meanLoss: mean,
      best: [...best.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      worst,
    };
    return { ...p, weak };
  });
}
