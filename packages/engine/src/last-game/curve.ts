import type { Color, Game } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import { winningChances, type MistakeKind } from '../mistakes/judgement';
import { replayGame } from '../replay';

/** Ошибка на графике партии: чья, какая и на каком полуходе. */
export interface CurveMark {
  ply: number;
  side: 'me' | 'opponent';
  kind: Exclude<MistakeKind, 'inaccuracy'>;
  san: string;
}

/** График партии: шансы игрока после каждого полухода и ошибки сторон. */
export interface GameCurve {
  /** 0..1 с точки зрения игрока: 1 — выигрыш, 0,5 — равно, 0 — проигрыш. `points[i]` — после `moves[i]`. */
  points: number[];
  marks: CurveMark[];
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/**
 * Ход партии одной линией — где перевес был и куда ушёл — и точки ошибок и зевков обеих
 * сторон (шум «лучший ход = сыгранный» отброшен). null — партию ещё не разобрал движок.
 */
export function gameCurve(game: Game, color: Color): GameCurve | null {
  const evals = game.evals?.slice(0, game.moves.length);
  const mine = findMistakes(game, color);
  const theirs = findMistakes(game, opposite(color));
  if (!evals || evals.length < 2 || !mine || !theirs) return null;
  const sign = color === 'white' ? 1 : -1;
  const points = evals.map((e) => (1 + sign * winningChances(e)) / 2);
  // После мата Lichess пишет пустую оценку (0,00) — линия упала бы к середине: мат — победа.
  const last = points.length - 1;
  if (replayGame(game)[last]?.san.endsWith('#'))
    points[last] = (last % 2 === 0) === (color === 'white') ? 1 : 0;
  const marks: CurveMark[] = [];
  for (const [side, found] of [
    ['me', mine],
    ['opponent', theirs],
  ] as const) {
    for (const m of found.mistakes) {
      if (m.kind === 'inaccuracy' || m.bestSan === m.san) continue;
      marks.push({ ply: m.ply, side, kind: m.kind, san: m.san });
    }
  }
  marks.sort((a, b) => a.ply - b.ply);
  return { points, marks };
}
