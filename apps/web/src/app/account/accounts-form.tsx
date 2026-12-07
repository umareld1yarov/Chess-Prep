'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { saveAccounts, type SaveAccountsState } from './actions';

const INITIAL: SaveAccountsState = { status: 'idle' };

export function AccountsForm({ accounts }: { accounts: PlayerAccount[] }) {
  const [state, action, pending] = useActionState(saveAccounts, INITIAL);
  const saved = (platform: PlayerAccount['platform']) =>
    accounts.find((a) => a.platform === platform)?.username;

  return (
    <form action={action} className="grid gap-3 sm:max-w-xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">
          Lichess
          <Input
            name="lichess"
            placeholder="ник на lichess.org"
            defaultValue={saved('lichess')}
            autoComplete="off"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Chess.com
          <Input
            name="chesscom"
            placeholder="ник на chess.com"
            defaultValue={saved('chesscom')}
            autoComplete="off"
          />
        </label>
      </div>
      {state.status === 'error' && <p className="text-sm text-loss">{state.message}</p>}
      {state.status === 'saved' && (
        <p className="text-sm text-win">
          Сохранено.{' '}
          <Link href="/me" className="underline underline-offset-2">
            Открыть «Мою игру»
          </Link>
        </p>
      )}
      <Button type="submit" disabled={pending} className="sm:justify-self-start">
        {pending ? 'Сохраняем…' : 'Сохранить'}
      </Button>
    </form>
  );
}
