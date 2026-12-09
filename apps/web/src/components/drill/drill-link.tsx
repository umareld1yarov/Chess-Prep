import Link from 'next/link';
import { Icon } from '@/components/icons';

/** Кнопка «сыграть дебют против соперника» — ведёт на прогон дебюта. */
export function DrillLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-felt px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-felt-dark"
    >
      {children}
      <Icon name="chevron" className="h-4 w-4" />
    </Link>
  );
}
