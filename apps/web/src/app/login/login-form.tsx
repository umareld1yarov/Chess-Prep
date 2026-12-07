'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { sendLoginLink, type LoginState } from './actions';

const INITIAL: LoginState = { status: 'idle' };

export function LoginForm() {
  const [state, action, pending] = useActionState(sendLoginLink, INITIAL);

  if (state.status === 'sent') {
    return (
      <div className="grid gap-2 rounded-xl border border-green-200 bg-green-50 p-5 text-sm">
        <p className="font-medium">Письмо отправлено на {state.email}.</p>
        <p>
          Откройте его и нажмите на ссылку — вы войдёте автоматически. Письмо может прийти через
          минуту; проверьте и «Спам».
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-3 sm:max-w-sm">
      <label className="grid gap-1.5 text-sm font-medium">
        Почта
        <Input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={state.email}
        />
      </label>
      {state.status === 'error' && <p className="text-sm text-loss">{state.message}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? 'Отправляем…' : 'Получить ссылку для входа'}
      </Button>
    </form>
  );
}
