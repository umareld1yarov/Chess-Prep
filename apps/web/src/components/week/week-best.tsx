import Link from 'next/link';
import type { ReactNode } from 'react';
import { Panel } from '@/components/me/panel';
import { cn } from '@/lib/utils';

const LINK = 'text-xs underline underline-offset-4 hover:text-ink';

function Tile({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value: ReactNode;
  tone?: 'win' | 'loss';
  children?: ReactNode;
}) {
  return (
    <div className="grid content-start gap-1 rounded-lg bg-stone-50 px-3 py-2">
      <div className="text-xs text-muted">{label}</div>
      <div
        className={cn(
          'text-2xl font-semibold',
          tone === 'win' && 'text-win',
          tone === 'loss' && 'text-loss',
        )}
      >
        {value}
      </div>
      {children}
    </div>
  );
}

/** «Лучшее и упущенное» недели тремя цифрами: подарки соперника, жертвы, упущенные победы. */
export function WeekBest({
  gifts,
  brilliant,
  missed,
  analyzed,
  trainHref,
}: {
  gifts: { total: number; punished: number };
  brilliant: number;
  missed: number;
  /** Разобранных партий за неделю: нет — нечего и считать. */
  analyzed: number;
  trainHref: string;
}) {
  const none = analyzed === 0 ? '—' : 0;
  return (
    <Panel icon="spark" title="Лучшее и упущенное">
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile
          label="Наказали его ошибок"
          value={gifts.total > 0 ? `${gifts.punished} из ${gifts.total}` : none}
        >
          {gifts.punished < gifts.total && (
            <Link href={`${trainHref}&focus=gift`} className={cn(LINK, 'text-muted')}>
              {gifts.total - gifts.punished} упущено · тренировать
            </Link>
          )}
        </Tile>
        <Tile
          label="Блестящих ходов"
          value={brilliant || none}
          tone={brilliant > 0 ? 'win' : undefined}
        />
        <Tile label="Упущено побед" value={missed || none} tone={missed > 0 ? 'loss' : undefined}>
          {missed > 0 && (
            <Link href={`${trainHref}&focus=convert`} className={cn(LINK, 'text-muted')}>
              Тренировать перевес
            </Link>
          )}
        </Tile>
      </div>
    </Panel>
  );
}
