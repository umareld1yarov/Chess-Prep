import type { Game } from './game';

/**
 * Отпечаток партии: те же ходы, оценки и часы — тот же разбор. Партии приходят из базы
 * новыми объектами на каждый запрос, поэтому запоминаем по содержимому, а не по объекту.
 */
export function gameFingerprint(game: Game): string {
  let h = 0;
  const add = (n: number) => (h = (h * 31 + n) | 0);
  const addText = (s: string) => {
    for (let i = 0; i < s.length; i++) add(s.charCodeAt(i));
  };
  for (const move of game.moves) addText(move);
  for (const e of game.evals ?? []) {
    add(e.mate !== undefined ? 100_000 + e.mate : (e.cp ?? 0));
    addText(e.best ?? '');
  }
  for (const c of game.clocks ?? []) add(Math.round(c * 10));
  return [
    game.platform,
    game.id,
    game.playedAt,
    game.timeClass,
    game.moves.length,
    game.evals?.length ?? 0,
    game.clocks?.length ?? 0,
    h,
  ].join(':');
}

/**
 * Запоминает дорогой расчёт по партии между запросами (в памяти сервера, последние `limit`).
 * Результат общий для всех вызовов — менять его нельзя.
 */
export function gameMemo<T>(limit = 2000) {
  const memo = new Map<string, T>();
  return (game: Game, variant: string, compute: () => T): T => {
    const key = `${gameFingerprint(game)}|${variant}`;
    if (memo.has(key)) {
      const value = memo.get(key) as T;
      // Свежие — в конец: вытесняются самые давние.
      memo.delete(key);
      memo.set(key, value);
      return value;
    }
    const value = compute();
    memo.set(key, value);
    if (memo.size > limit) {
      const oldest = memo.keys().next();
      if (!oldest.done) memo.delete(oldest.value);
    }
    return value;
  };
}
