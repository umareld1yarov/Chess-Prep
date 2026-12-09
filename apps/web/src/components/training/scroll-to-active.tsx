'use client';

import { useEffect, useRef } from 'react';

/**
 * На телефоне темы — прокручиваемая лента: выбранная тема может оказаться за краем.
 * Сдвигает ленту (родителя) так, чтобы она была видна; страницу по вертикали не трогает.
 */
export function ScrollToActive() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const strip = ref.current?.parentElement;
    const active = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!strip || !active || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft =
      active.offsetLeft - strip.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }, []);
  return <span ref={ref} hidden />;
}
