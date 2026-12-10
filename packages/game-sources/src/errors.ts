import type { Platform } from '@chess-prep/engine';

/** Название площадки для текста ошибки: её видит игрок. */
const NAME: Record<Platform, string> = { lichess: 'Lichess', chesscom: 'Chess.com' };

export class GameSourceError extends Error {
  constructor(
    message: string,
    readonly platform: Platform,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class PlayerNotFoundError extends GameSourceError {
  constructor(
    platform: Platform,
    readonly username: string,
  ) {
    super(`Игрок «${username}» не найден на ${NAME[platform]}`, platform);
  }
}

/** Платформа ответила 429. Lichess просит подождать минуту перед повтором. */
export class RateLimitedError extends GameSourceError {
  constructor(platform: Platform) {
    super(`${NAME[platform]} ограничивает частоту запросов — попробуйте через минуту`, platform);
  }
}

/** Общая проверка HTTP-ответа платформы. */
export function assertOk(res: Response, platform: Platform, username: string): void {
  if (res.ok) return;
  if (res.status === 404) throw new PlayerNotFoundError(platform, username);
  if (res.status === 429) throw new RateLimitedError(platform);
  throw new GameSourceError(
    `${NAME[platform]} не отвечает (ошибка ${res.status}) — попробуйте позже`,
    platform,
  );
}
