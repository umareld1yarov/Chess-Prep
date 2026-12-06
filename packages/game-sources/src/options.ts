export interface FetchGamesOptions {
  /** Максимум партий с одной платформы (самые свежие). */
  max: number;
  /** Только партии не раньше этой даты, мс с эпохи Unix. */
  since?: number;
  signal?: AbortSignal;
  /** Подменяется в тестах. */
  fetchFn?: typeof fetch;
  /** Chess.com просит указывать контакт в User-Agent. */
  userAgent?: string;
}

export const DEFAULT_USER_AGENT = 'chess-prep/0.1';
