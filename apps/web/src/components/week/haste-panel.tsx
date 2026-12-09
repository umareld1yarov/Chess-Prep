import type { FastErrors } from '@chess-prep/engine';
import { Panel } from '@/components/me/panel';
import { fastText } from '@/lib/fast-text';
import { TIME_CLASS_LABEL } from '@/lib/format';
import { cn } from '@/lib/utils';

const TONE = { bad: 'text-loss', ok: 'text-win', none: 'text-muted' } as const;

/** Спешка: ошибки на быстрых ходах при достаточном времени против обдуманных ходов. */
export function HastePanel({ fast, checkHref }: { fast: FastErrors; checkHref: string }) {
  const { title, text, tone } = fastText(fast);
  return (
    <Panel
      icon="clock"
      title="Спешка"
      aside={<span>{TIME_CLASS_LABEL[fast.timeClass].toLowerCase()}, все разобранные партии</span>}
      {...(tone === 'bad' && { more: { href: checkHref, label: 'Проверка перед ходом' } })}
    >
      <p className={cn('text-lg font-semibold', TONE[tone])}>{title}</p>
      <p className="text-sm leading-relaxed text-stone-700">{text}</p>
    </Panel>
  );
}
