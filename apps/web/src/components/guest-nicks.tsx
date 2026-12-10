'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { GUEST_NICKS_KEY, parseNicks, restoreHref } from '@/lib/guest-nicks';
import { ownNicks } from '@/lib/nav-query';

/**
 * Запоминает ники гостя и подставляет их при следующем заходе: «Моя игра» открывается
 * сразу с отчётом. Ничего не рисует.
 */
export function GuestNicks({ pathname, params }: { pathname: string; params: URLSearchParams }) {
  const router = useRouter();
  const search = params.toString();
  useEffect(() => {
    const current = new URLSearchParams(search);
    try {
      const own = ownNicks(pathname, current);
      if (own) {
        window.localStorage.setItem(GUEST_NICKS_KEY, JSON.stringify(own));
        return;
      }
      const href = restoreHref(
        pathname,
        current,
        parseNicks(window.localStorage.getItem(GUEST_NICKS_KEY)),
      );
      if (href) router.replace(href);
    } catch {
      // Хранилище недоступно (приватный режим) — просто без запоминания.
    }
  }, [pathname, search, router]);
  return null;
}
