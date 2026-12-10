/** Кнопка «куда дальше» после итога сессии. */
export interface NextLink {
  href: string;
  label: string;
  primary?: boolean;
}

/**
 * Куда дальше после ошибок партии или недели: назад к партии (или к итогам недели)
 * и на тренировку на сегодня. Для остальных сессий — undefined: там «Ещё позиции».
 * `baseQuery` — ники из адреса (lichess=…&chesscom=…).
 */
export function sessionNext(
  baseQuery: string,
  { game, week, habits }: { game?: string | undefined; week?: boolean; habits?: boolean },
): NextLink[] | undefined {
  const today = { href: `/train?${baseQuery}`, label: 'Тренировка на сегодня', primary: true };
  if (game) {
    const params = new URLSearchParams(baseQuery);
    params.set('game', game);
    return [{ href: `/me?${params.toString()}#last-game`, label: '← К партии' }, today];
  }
  if (week) return [{ href: `/me/week?${baseQuery}`, label: '← Итоги недели' }, today];
  if (habits) return [{ href: `/openings?${baseQuery}`, label: '← Дебюты' }, today];
  return undefined;
}
