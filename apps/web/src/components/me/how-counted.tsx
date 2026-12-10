import type { ReactNode } from 'react';

/** «Как считали» — пояснение к цифрам карточки по клику, а не сноской на виду. */
export function HowCounted({ children }: { children: ReactNode }) {
  return (
    <details className="group text-xs text-muted">
      <summary className="w-fit cursor-pointer list-none underline decoration-stone-300 underline-offset-4 hover:text-ink [&::-webkit-details-marker]:hidden">
        Как считали
      </summary>
      <p className="mt-1.5 max-w-prose leading-relaxed">{children}</p>
    </details>
  );
}
