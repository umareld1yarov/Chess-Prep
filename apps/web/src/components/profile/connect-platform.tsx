'use client';

import { useActionState } from 'react';
import type { Platform, PlayerAccount } from '@chess-prep/engine';
import { saveAccounts, type SaveAccountsState } from '@/app/account/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PLATFORM_NAME } from './labels';

const INITIAL: SaveAccountsState = { status: 'idle' };

const SITE: Record<Platform, string> = { lichess: 'lichess.org', chesscom: 'chess.com' };

/** Вторая площадка ещё не подключена: одно поле для ника, сохранённые ники не трогаем. */
export function ConnectPlatform({
  platform,
  accounts,
}: {
  platform: Platform;
  accounts: PlayerAccount[];
}) {
  const [state, action, pending] = useActionState(saveAccounts, INITIAL);
  return (
    <form
      action={action}
      className="grid gap-3 rounded-xl border border-dashed border-stone-300 p-5"
    >
      {accounts.map((a) => (
        <input key={a.platform} type="hidden" name={a.platform} value={a.username} />
      ))}
      <div className="grid gap-1">
        <h2 className="text-base font-semibold">Играете и на {PLATFORM_NAME[platform]}?</h2>
        <p className="text-sm text-muted">
          Добавьте ник — партии с обеих площадок попадут в один разбор, а рейтинги — сюда.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Input
          name={platform}
          placeholder={`ник на ${SITE[platform]}`}
          aria-label={`Ник на ${PLATFORM_NAME[platform]}`}
          autoComplete="off"
          required
          className="w-56"
        />
        <Button type="submit" disabled={pending}>
          {pending ? 'Подключаем…' : 'Подключить'}
        </Button>
      </div>
      {state.status === 'error' && <p className="text-sm text-loss">{state.message}</p>}
    </form>
  );
}
