import { Chess } from 'chess.js';
import type { Color, Game } from '../game';
import { findMistakes, type Mistake } from '../mistakes/find-mistakes';
import { punishChecks } from '../opponent-bot/punish';

/** Больше моментов на одну партию не показываем: 2–3 главных, а не весь список. */
export const MAX_MOMENTS = 3;

/**
 * Ключевой момент партии:
 * - `my-error` — ваша ошибка или зевок;
 * - `missed-punish` — соперник ошибся, а вы ответили неточно и подарок упустили (ваша ошибка
 *   сразу после его ошибки);
 * - `punished` — соперник ошибся, и вы наказали.
 */
export type MomentKind = 'my-error' | 'missed-punish' | 'punished';

export interface KeyMoment {
  kind: MomentKind;
  /** Ваша ошибка (`my-error`, `missed-punish`) или ошибка соперника (`punished`). */
  mistake: Mistake;
  /** Ошибка соперника ходом раньше (`missed-punish`). */
  opponentError?: Mistake;
  /** Ваш ответ на его ошибку (`punished`). */
  replySan?: string;
  /** Позиция, которую показываем: перед вашим ходом. */
  fen: string;
  /** Полуход, перед которым стоит позиция `fen`: с него можно переиграть. */
  ply: number;
  /** Ваша ошибка: сколько думали над ходом и сколько было на часах (если часы есть). */
  clock?: { spent: number; left: number; fast: boolean };
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');
const serious = (m: Mistake) => m.kind !== 'inaccuracy';
/** Движок на другой глубине советует тот же ход — это шум оценки, а не ошибка. */
const real = (m: Mistake) => m.bestSan !== m.san;

/** Позиция после хода `m` (ход соперника): перед вашим ответом. */
export function fenAfter(m: Mistake): string {
  const chess = new Chess(m.fenBefore);
  chess.move(m.san);
  return chess.fen();
}

/**
 * 2–3 момента, которые решили партию, по ходу партии: самые дорогие ваши ошибки
 * (с пометкой, если вы упустили подарок соперника) и одна наказанная ошибка соперника —
 * чтобы было видно и то, что получилось. null — партия ещё не разобрана движком.
 */
export function keyMoments(game: Game, color: Color, max = MAX_MOMENTS): KeyMoment[] | null {
  const mine = findMistakes(game, color);
  const theirs = findMistakes(game, opposite(color));
  if (!mine || !theirs) return null;
  const theirErrors = theirs.mistakes.filter(serious);
  const byPly = new Map(theirErrors.map((m) => [m.ply, m]));

  // Тот же лучший ход, упущенный и следующим ходом, — одна мысль: берём более дорогой раз.
  const kept: Mistake[] = [];
  for (const m of mine.mistakes
    .filter((m) => serious(m) && real(m))
    .sort((a, b) => b.loss - a.loss)) {
    if (!kept.some((k) => k.bestSan === m.bestSan && Math.abs(k.ply - m.ply) === 2)) kept.push(m);
  }
  const myMoments: KeyMoment[] = kept.map((m) => {
    const opponentError = byPly.get(m.ply - 1);
    return {
      kind: opponentError ? 'missed-punish' : 'my-error',
      mistake: m,
      ...(opponentError && { opponentError }),
      fen: m.fenBefore,
      ply: m.ply,
    };
  });

  const checks = punishChecks(
    game,
    color,
    theirErrors.map((m) => m.ply),
  );
  const punished = checks
    .filter((c) => c.punished)
    .flatMap((c): KeyMoment[] => {
      const m = byPly.get(c.ply);
      if (!m) return [];
      return [
        { kind: 'punished', mistake: m, replySan: c.replySan, fen: fenAfter(m), ply: c.ply + 1 },
      ];
    })
    .sort((a, b) => b.mistake.loss - a.mistake.loss);

  // Подарок упущен и неточным ответом: ошибкой это не считается, но шанс ушёл.
  const inaccurate = new Map(
    mine.mistakes.filter((m) => m.kind === 'inaccuracy' && real(m)).map((m) => [m.ply, m]),
  );
  const slipped = checks
    .filter((c) => !c.punished && inaccurate.has(c.ply + 1))
    .flatMap((c): KeyMoment[] => {
      const m = inaccurate.get(c.ply + 1);
      const opponentError = byPly.get(c.ply);
      if (!m || !opponentError) return [];
      return [{ kind: 'missed-punish', mistake: m, opponentError, fen: m.fenBefore, ply: m.ply }];
    })
    .sort((a, b) => (b.opponentError?.loss ?? 0) - (a.opponentError?.loss ?? 0));
  const own = [...myMoments, ...slipped];

  // Свои ошибки важнее: одна строка — под удачу, если она есть и места хватает.
  const best = punished[0];
  const ownSlots = best && own.length > 0 && max > 1 ? max - 1 : max;
  const picked = [...own.slice(0, ownSlots)];
  if (best && picked.length < max) picked.push(best);
  if (picked.length < max) picked.push(...punished.slice(1, 1 + max - picked.length));
  return picked.sort((a, b) => a.ply - b.ply);
}
