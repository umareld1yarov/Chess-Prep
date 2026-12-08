'use client';

import { useState } from 'react';
import { THEME_COOKIE, type Theme } from '@/lib/theme';
import { cn } from '@/lib/utils';

const LABEL: Record<Theme, string> = { light: 'Светлая', dark: 'Тёмная' };

/** Переключатель темы: меняет атрибут на <html> и запоминает выбор в cookie на год. */
export function ThemeToggle({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState(initial);
  const choose = (t: Theme) => {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    document.cookie = `${THEME_COOKIE}=${t}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <div
      role="radiogroup"
      aria-label="Тема оформления"
      className="grid grid-cols-2 gap-1 rounded-lg border border-stone-200 p-1 text-sm"
    >
      {(['light', 'dark'] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={theme === t}
          onClick={() => choose(t)}
          className={cn(
            'rounded-md px-2 py-1.5 transition-colors',
            theme === t ? 'bg-stone-100 font-medium text-ink' : 'text-muted hover:text-ink',
          )}
        >
          {LABEL[t]}
        </button>
      ))}
    </div>
  );
}
