import type { Color } from '../game';
import type { MoveNode } from '../move-tree';
import type { OutcomeStats } from '../stats';

/** Кто делает ход: пользователь или его соперник. */
export type Side = 'me' | 'opponent';

export interface LinePly {
  san: string;
  /** Номер полухода: 1 — первый ход белых. */
  ply: number;
  by: Side;
  /** Как часто этот ход выбирает тот, кто ходит (среди его партий в этой позиции), 0..1. */
  share: number;
  /** Результаты обоих в партиях, дошедших до этого хода. */
  me: OutcomeStats;
  opponent: OutcomeStats;
}

/** Почему ожидаемая линия закончилась — с этого места и стоит готовиться. */
export type LineEnd =
  /** Дальше дерево ходов не строится. */
  | { kind: 'depth' }
  /** У того, чей ход, нет повторяющегося продолжения в этой позиции. */
  | { kind: 'no-data'; side: Side }
  /** `by` обычно играет `san`, а у второй стороны после этого хода нет партий. */
  | { kind: 'unknown-move'; san: string; by: Side };

export interface ExpectedLine {
  moves: LinePly[];
  end: LineEnd;
}

/**
 * Самая вероятная линия встречи: на своём ходу каждый играет свой самый частый
 * (с учётом свежести) ход. Идём, пока позиция есть в партиях обоих.
 */
export function expectedLine(
  myTree: readonly MoveNode[],
  opponentTree: readonly MoveNode[],
  myColor: Color,
  myGames: number,
  opponentGames: number,
  maxPly: number,
): ExpectedLine {
  const moves: LinePly[] = [];
  let mine = myTree;
  let theirs = opponentTree;
  let myParent = myGames;
  let theirParent = opponentGames;

  for (let ply = 1; ; ply++) {
    if (ply > maxPly) return { moves, end: { kind: 'depth' } };
    const by: Side = (ply % 2 === 1) === (myColor === 'white') ? 'me' : 'opponent';
    const choice = (by === 'me' ? mine : theirs)[0];
    if (!choice) return { moves, end: { kind: 'no-data', side: by } };
    const other = (by === 'me' ? theirs : mine).find((n) => n.san === choice.san);
    if (!other) return { moves, end: { kind: 'unknown-move', san: choice.san, by } };

    const myNode = by === 'me' ? choice : other;
    const theirNode = by === 'me' ? other : choice;
    moves.push({
      san: choice.san,
      ply,
      by,
      share: choice.stats.games / (by === 'me' ? myParent : theirParent),
      me: myNode.stats,
      opponent: theirNode.stats,
    });
    mine = myNode.children;
    theirs = theirNode.children;
    myParent = myNode.stats.games;
    theirParent = theirNode.stats.games;
  }
}
