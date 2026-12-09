'use client';

import { useState } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import { AccountsForm } from '@/app/account/accounts-form';
import { logout } from '@/app/login/actions';
import { PLATFORM_NAME } from './labels';

/** Настройки внизу профиля: ники (форма по кнопке) и почта со входом. */
export function ProfileSettings({
  accounts,
  email,
}: {
  accounts: PlayerAccount[];
  email: string | null;
}) {
  // Без ников профилю нечего показать — форма сразу открыта.
  const [editing, setEditing] = useState(accounts.length === 0);
  const nicks = (['chesscom', 'lichess'] as const).map((platform) => {
    const nick = accounts.find((a) => a.platform === platform)?.username;
    return `${PLATFORM_NAME[platform]}: ${nick ?? 'не подключён'}`;
  });

  return (
    <section className="grid gap-4 border-t border-stone-200 pt-6 text-sm">
      <h2 className="text-base font-semibold">Настройки</h2>
      <div className="grid gap-3">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="w-20 text-muted">Ники</span>
          <span className="min-w-0 flex-1">{nicks.join(', ')}</span>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-felt hover:text-felt-dark"
            >
              Изменить
            </button>
          )}
        </div>
        {editing && (
          <div className="grid gap-2 sm:pl-24">
            <AccountsForm accounts={accounts} />
            {accounts.length > 0 && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="justify-self-start text-muted hover:text-ink"
              >
                Скрыть
              </button>
            )}
          </div>
        )}
        <form action={logout} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="w-20 text-muted">Почта</span>
          <span className="min-w-0 flex-1 truncate">{email ?? 'не указана'}</span>
          <button type="submit" className="text-muted hover:text-loss">
            Выйти
          </button>
        </form>
      </div>
    </section>
  );
}
