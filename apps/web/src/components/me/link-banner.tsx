import Link from 'next/link';
import { Icon, type IconName } from '@/components/icons';

/** Вход из «Моей игры» в отдельный раздел: иконка, заголовок, строка и «Посмотреть». */
export function LinkBanner({
  href,
  icon,
  title,
  text,
}: {
  href: string;
  icon: IconName;
  title: string;
  text: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-stone-200 bg-sheet px-5 py-4 transition-colors hover:border-felt/50"
    >
      <Icon name={icon} className="h-5 w-5 text-muted" />
      <span className="grid gap-0.5">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted">{text}</span>
      </span>
      <span className="ml-auto inline-flex items-center gap-1 text-sm text-felt group-hover:text-felt-dark">
        Посмотреть
        <Icon name="chevron" className="h-4 w-4" />
      </span>
    </Link>
  );
}
