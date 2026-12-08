'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Icon } from '@/components/icons';

/** Сколько последних партий разбирать. Адреса готовит сервер, здесь — только переход. */
export function PeriodSelect({
  options,
  selected,
}: {
  options: { value: string; label: string; href: string }[];
  selected: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="relative inline-flex items-center gap-2 rounded-full border border-stone-200 bg-sheet py-2 pr-9 pl-4 text-sm">
      <Icon name="calendar" className="h-4 w-4 text-muted" />
      <span className="sr-only">Какие партии разбирать</span>
      <select
        value={selected}
        disabled={pending}
        onChange={(e) => {
          const href = options.find((o) => o.value === e.target.value)?.href;
          if (href) start(() => router.push(href));
        }}
        className="appearance-none bg-transparent pr-1 outline-none disabled:opacity-60"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-sheet">
            {o.label}
          </option>
        ))}
      </select>
      <Icon
        name="chevron"
        className="pointer-events-none absolute right-3 h-4 w-4 rotate-90 text-muted"
      />
    </label>
  );
}
