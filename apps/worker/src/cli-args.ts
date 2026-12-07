import type { Platform, PlayerAccount } from '@chess-prep/engine';

/** «lichess:ник» или «chesscom:ник» → аккаунт. */
export function parseAccount(arg: string): PlayerAccount {
  const [platform, username] = arg.split(':');
  if ((platform !== 'lichess' && platform !== 'chesscom') || !username) {
    throw new Error(`Ожидается lichess:<ник> или chesscom:<ник>, получено «${arg}»`);
  }
  if (!/^[A-Za-z0-9_-]{2,30}$/.test(username)) throw new Error(`Неверный ник «${username}»`);
  return { platform: platform satisfies Platform, username };
}

/** Значение флага вида `--limit 20`; undefined — флага нет. */
export function flagValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

/** Позиционные аргументы (без флагов и их значений). */
export function positional(args: readonly string[], valueFlags: readonly string[]): string[] {
  return args.filter((a, i) => !a.startsWith('--') && !valueFlags.includes(args[i - 1] ?? ''));
}
