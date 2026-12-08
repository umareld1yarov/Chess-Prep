import type { Game, MoveEval, Platform, PlayerAccount } from '@chess-prep/engine';
import type { Db } from '../client';
import type { Json } from '../database.types';
import { cachedGameSchema } from '../game-cache/game-schema';

/** Оценка позиции из общего кеша: с точки зрения белых, с глубиной расчёта. */
export interface StoredEval extends MoveEval {
  depth: number;
  /** Главная линия движка в UCI, начиная с лучшего хода. */
  pv?: string[];
}

const fail = (what: string, message: string) => new Error(`Оценки: не удалось ${what}: ${message}`);

/** PostgREST передаёт фильтр in() в адресе — делим длинные списки FEN на части. */
const CHUNK = 40;

function parseGames(rows: { data: Json }[]): Game[] {
  return rows.flatMap((row) => {
    const parsed = cachedGameSchema.safeParse(row.data);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Партии без оценок, свежие первыми: всех игроков или только указанных аккаунтов. */
export async function readUnanalyzedGames(
  db: Db,
  limit: number,
  accounts: readonly PlayerAccount[] = [],
): Promise<Game[]> {
  const base = () =>
    db
      .from('games')
      .select('data')
      .is('data->evals', null)
      .order('played_at', { ascending: false })
      .limit(limit);
  if (accounts.length === 0) {
    const { data, error } = await base();
    if (error) throw fail('прочитать очередь', error.message);
    return parseGames(data);
  }
  const games: Game[] = [];
  for (const account of accounts) {
    const u = account.username.toLowerCase();
    // Ник проверен регуляркой [A-Za-z0-9_-], поэтому безопасен внутри фильтра or().
    const { data, error } = await base()
      .eq('platform', account.platform)
      .or(`white.eq.${u},black.eq.${u}`);
    if (error) throw fail('прочитать очередь', error.message);
    games.push(...parseGames(data));
  }
  return games.sort((a, b) => b.playedAt - a.playedAt).slice(0, limit);
}

/** Записывает оценки в сохранённую партию. */
export async function saveGameEvals(db: Db, game: Game, evals: MoveEval[]): Promise<void> {
  const data = { ...game, evals } as unknown as NonNullable<Json>;
  const { error } = await db
    .from('games')
    .update({ data })
    .eq('platform', game.platform)
    .eq('id', game.id);
  if (error) throw fail('сохранить оценки партии', error.message);
}

/** Оценки из общего кеша не мельче `minDepth`, по ключу позиции (см. `positionKey`). */
export async function readPositionEvals(
  db: Db,
  keys: readonly string[],
  minDepth: number,
): Promise<Map<string, StoredEval>> {
  const result = new Map<string, StoredEval>();
  const unique = [...new Set(keys)];
  for (let i = 0; i < unique.length; i += CHUNK) {
    const { data, error } = await db
      .from('position_evals')
      .select('fen, depth, cp, mate, best, pv')
      .in('fen', unique.slice(i, i + CHUNK))
      .gte('depth', minDepth);
    if (error) throw fail('прочитать кеш позиций', error.message);
    for (const row of data) {
      result.set(row.fen, {
        depth: row.depth,
        ...(row.mate !== null ? { mate: row.mate } : { cp: row.cp ?? 0 }),
        ...(row.best && { best: row.best }),
        ...(row.pv && { pv: row.pv.split(' ') }),
      });
    }
  }
  return result;
}

/** Сохраняет свежие оценки в общий кеш. */
export async function savePositionEvals(
  db: Db,
  entries: ReadonlyMap<string, StoredEval>,
): Promise<void> {
  if (entries.size === 0) return;
  const rows = [...entries].map(([fen, e]) => ({
    fen,
    depth: e.depth,
    cp: e.mate === undefined ? (e.cp ?? 0) : null,
    mate: e.mate ?? null,
    best: e.best ?? null,
    pv: e.pv?.join(' ') ?? null,
  }));
  const { error } = await db.from('position_evals').upsert(rows, { onConflict: 'fen' });
  if (error) throw fail('сохранить кеш позиций', error.message);
}

/** Одна сохранённая партия из общего кеша; null — такой нет. */
export async function readCachedGame(db: Db, platform: Platform, id: string): Promise<Game | null> {
  const { data, error } = await db
    .from('games')
    .select('data')
    .eq('platform', platform)
    .eq('id', id)
    .maybeSingle();
  if (error) throw fail('прочитать партию', error.message);
  return data ? (parseGames([data])[0] ?? null) : null;
}

/**
 * Оценки из браузера пользователя: записываются, только если у партии их ещё нет, — разбор
 * воркера или Lichess не перезаписать. true — сохранено.
 */
export async function saveMissingGameEvals(
  db: Db,
  game: Game,
  evals: MoveEval[],
): Promise<boolean> {
  const data = { ...game, evals } as unknown as NonNullable<Json>;
  const { data: rows, error } = await db
    .from('games')
    .update({ data })
    .eq('platform', game.platform)
    .eq('id', game.id)
    .is('data->evals', null)
    .select('id');
  if (error) throw fail('сохранить оценки партии', error.message);
  return rows.length > 0;
}
