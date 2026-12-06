import type { Platform } from '@chess-prep/engine';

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
    super(`Игрок «${username}» не найден на ${platform}`, platform);
  }
}

/** Платформа ответила 429. Lichess просит подождать минуту перед повтором. */
export class RateLimitedError extends GameSourceError {
  constructor(platform: Platform) {
    super(`${platform} ограничивает частоту запросов, попробуйте через минуту`, platform);
  }
}

/** Общая проверка HTTP-ответа платформы. */
export function assertOk(res: Response, platform: Platform, username: string): void {
  if (res.ok) return;
  if (res.status === 404) throw new PlayerNotFoundError(platform, username);
  if (res.status === 429) throw new RateLimitedError(platform);
  throw new GameSourceError(`${platform} ответил ${res.status} ${res.statusText}`, platform);
}
