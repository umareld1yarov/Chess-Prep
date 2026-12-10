import type { Color, Game, PlayerAccount } from '../game';
import { openingGames, POINTS, type OpeningGame, type OpeningSlot } from './games';

/** Дебют в репертуаре игрока: партии, очки и ошибки в дебюте. */
export interface MyOpening {
  family: string;
  games: number;
  points: number;
  /** Партий, разобранных движком, и ошибок с зевками в дебюте в них. */
  analyzed: number;
  errors: number;
  lastPlayed: number;
}

/** Часть репертуара: белыми, чёрными против 1.e4, против 1.d4, против остального. */
export interface RepertoireSlot {
  slot: OpeningSlot;
  color: Color;
  games: number;
  points: number;
  /** Самые частые первыми. */
  openings: MyOpening[];
}

const ORDER: readonly OpeningSlot[] = ['white', 'e4', 'd4', 'other'];

function summarize(list: readonly OpeningGame[]): MyOpening[] {
  const by = new Map<string, MyOpening>();
  for (const g of list) {
    const o = by.get(g.family) ?? {
      family: g.family,
      games: 0,
      points: 0,
      analyzed: 0,
      errors: 0,
      lastPlayed: 0,
    };
    o.games += 1;
    o.points += POINTS[g.outcome];
    if (g.errors) {
      o.analyzed += 1;
      o.errors += g.errors.length;
    }
    o.lastPlayed = Math.max(o.lastPlayed, g.game.playedAt);
    by.set(g.family, o);
  }
  return [...by.values()].sort((a, b) => b.games - a.games || b.lastPlayed - a.lastPlayed);
}

/**
 * Дебюты игрока по его партиям, все контроли вместе: что он играет белыми и что встречает
 * чёрными против 1.e4 и 1.d4 — с очками и ошибками в дебюте.
 */
export function myRepertoire(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): RepertoireSlot[] {
  const all = openingGames(games, accounts);
  return ORDER.flatMap((slot) => {
    const list = all.filter((g) => g.slot === slot);
    if (list.length === 0) return [];
    return [
      {
        slot,
        color: slot === 'white' ? 'white' : 'black',
        games: list.length,
        points: list.reduce((sum, g) => sum + POINTS[g.outcome], 0),
        openings: summarize(list),
      } satisfies RepertoireSlot,
    ];
  });
}
