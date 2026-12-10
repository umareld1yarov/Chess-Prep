import type { FastErrors } from '@chess-prep/engine';
import { HowCounted } from '@/components/me/how-counted';
import { Panel } from '@/components/me/panel';
import { fastText } from '@/lib/fast-text';
import { TIME_CLASS_LABEL } from '@/lib/format';
import { cn } from '@/lib/utils';

const TONE = { bad: 'text-loss', ok: 'text-win', none: 'text-muted' } as const;

function Rate({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  return (
    <div className="rounded-lg bg-stone-50 px-3 py-2">
      <div className="text-xs text-muted">{label}</div>
      <div className={cn('text-2xl font-semibold', bad && 'text-loss')}>{value}</div>
      <div className="text-xs text-muted">ошибок на 100 ходов</div>
    </div>
  );
}

/** Спешка: ошибки на быстрых ходах при достаточном времени против обдуманных ходов. */
export function HastePanel({ fast, checkHref }: { fast: FastErrors; checkHref: string }) {
  const { title, short, tone, rates } = fastText(fast);
  return (
    <Panel
      icon="clock"
      title="Спешка"
      aside={<span>{TIME_CLASS_LABEL[fast.timeClass].toLowerCase()}</span>}
      {...(tone === 'bad' && { more: { href: checkHref, label: 'Проверка перед ходом' } })}
    >
      <p className={cn('text-lg font-semibold', TONE[tone])}>{title}</p>
      {rates && (
        <div className="grid grid-cols-2 gap-3">
          <Rate
            label={`Ходы быстрее ${rates.threshold} с`}
            value={rates.fast}
            bad={tone === 'bad'}
          />
          <Rate label="Обдуманные ходы" value={rates.slow} />
        </div>
      )}
      <p className="text-sm text-stone-700">{short}</p>
      {rates && (
        <HowCounted>
          Ошибки и зевки, все разобранные партии. Цейтнот и первые 10 ходов не считаем.
        </HowCounted>
      )}
    </Panel>
  );
}
