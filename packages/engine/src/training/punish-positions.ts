import { Chess } from 'chess.js';
import type { Color, Game, MoveEval, PlayerAccount } from '../game';
import { gameMemo } from '../game-memo';
import { findMistakes } from '../mistakes/find-mistakes';
import { motifGroup, type MotifGroup } from '../mistakes/motif-group';
import { classifyOpening } from '../opening-book/classify';
import { punishChecks } from '../opponent-bot/punish';
import { playerColor } from '../player';
import { replayGame } from '../replay';
import { lineFrom, type TrainingPosition } from './positions';

/** Позиций в одной подготовке: ~10 минут перед партией. */
export const PUNISH_SIZE = 12;
/**
 * После его хода у наказывающего перевес не меньше полутора пешек (или мат): иначе это
 * не «наказать», а просто играть дальше — он упустил свой перевес, а не подарил.
 */
const MIN_EDGE_CP = 150;

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

function edge(e: MoveEval | undefined, side: Color): boolean {
  if (!e) return false;
  const sign = side === 'white' ? 1 : -1;
  if (e.mate !== undefined) return e.mate * sign > 0;
  return (e.cp ?? 0) * sign >= MIN_EDGE_CP;
}

function sanOf(fen: string, uci: string): string | null {
  try {
    const promotion = uci.length > 4 ? uci[4] : undefined;
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion }).san;
  } catch {
    return null;
  }
}

const memo = gameMemo<TrainingPosition[]>();

/** Его серьёзные ошибки в одной партии: позиция после его хода, ходит тот, кто наказывает. */
function gamePunish(game: Game, his: Color): TrainingPosition[] {
  const mistakes = (findMistakes(game, his)?.mistakes ?? []).filter(
    (m) =>
      m.kind !== 'inaccuracy' && m.bestSan !== m.san && edge(game.evals?.[m.ply], opposite(his)),
  );
  if (mistakes.length === 0) return [];
  const replay = replayGame(game);
  const checks = new Map(
    punishChecks(
      game,
      opposite(his),
      mistakes.map((m) => m.ply),
    ).map((c) => [c.ply, c]),
  );
  const opening = classifyOpening(game.moves, () => replay)?.family ?? null;
  const result: TrainingPosition[] = [];
  for (const m of mistakes) {
    const hisMove = replay[m.ply];
    const reply = replay[m.ply + 1];
    const check = checks.get(m.ply);
    if (!hisMove || !reply || !check) continue;
    // Наказали в партии — ответ и есть решение; упустили — ход из оценок (нет — посчитает браузер).
    const after = game.evals?.[m.ply + 1];
    const bestUci = check.punished ? reply.lan : (after?.best ?? '');
    const bestSan = check.punished
      ? reply.san
      : bestUci
        ? (sanOf(reply.before, bestUci) ?? '')
        : '';
    result.push({
      id: `punish:${game.platform}:${game.id}:${m.ply}`,
      fen: reply.before,
      color: opposite(his),
      moveNumber: Math.floor((m.ply + 1) / 2) + 1,
      playedSan: reply.san,
      bestSan,
      bestUci: bestSan ? bestUci : '',
      line: bestSan ? (check.punished ? [bestSan] : lineFrom(bestSan, after?.line)) : [],
      kind: m.kind === 'blunder' ? 'blunder' : 'mistake',
      phase: m.phase,
      loss: m.loss,
      url: m.url,
      playedAt: m.playedAt,
      timeClass: m.timeClass,
      clock: null,
      timeTrouble: false,
      opening,
      motif: m.motif,
      winning: false,
      sacrifice: false,
      gift: { san: m.san },
      punish: { san: m.san, punished: check.punished },
      lastMove: hisMove.lan,
    });
  }
  return result;
}

/** Подготовка к сопернику: позиции и его главная привычка (тема, где он ошибается чаще всего). */
export interface PunishSet {
  positions: TrainingPosition[];
  habit: MotifGroup | null;
  /** Всего его серьёзных ошибок с перевесом для вас — сколько было из чего выбирать. */
  total: number;
}

/**
 * «Накажи его ошибки»: позиции из партий соперника сразу после его серьёзной ошибки — вы за
 * того, кто должен наказать. Сначала его главная привычка (самая частая тема), потом самые
 * дорогие; одна позиция — один раз.
 */
export function punishPositions(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  size = PUNISH_SIZE,
): PunishSet {
  const all: TrainingPosition[] = [];
  const seen = new Set<string>();
  for (const game of [...games].sort((a, b) => b.playedAt - a.playedAt)) {
    const his = playerColor(game, accounts);
    if (!his) continue;
    for (const p of memo(game, his, () => gamePunish(game, his))) {
      const key = p.fen.split(' ').slice(0, 4).join(' ');
      if (seen.has(key)) continue;
      seen.add(key);
      all.push(p);
    }
  }
  const counts = new Map<MotifGroup, number>();
  for (const p of all) {
    const g = motifGroup(p.motif.type);
    if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  const habit = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const rank = (p: TrainingPosition) => (habit && motifGroup(p.motif.type) === habit ? 1 : 0);
  const positions = [...all].sort((a, b) => rank(b) - rank(a) || b.loss - a.loss).slice(0, size);
  return { positions, habit, total: all.length };
}
