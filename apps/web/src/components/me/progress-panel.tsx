import type {
  Platform,
  ProgressMetric,
  ProgressReport,
  TimeClass,
  WeekPoint,
} from '@chess-prep/engine';
import { PLATFORM_NAME } from '@/components/profile/labels';
import { percent, TIME_CLASS_LABEL } from '@/lib/format';
import { cn } from '@/lib/utils';
import { NoData, Panel } from './panel';
import { Sparkline } from './sparkline';

type Key = 'blunders' | 'errors' | 'timeTrouble';

const METRICS: { key: Key; label: string; unit: string }[] = [
  { key: 'blunders', label: 'Зевки', unit: 'на 100 ходов' },
  { key: 'errors', label: 'Ошибки', unit: 'на 100 ходов' },
  { key: 'timeTrouble', label: 'Цейтноты', unit: 'партий' },
];

const decimal = (x: number) => x.toFixed(1).replace('.', ',');
const format = (key: Key, v: number) => (key === 'timeTrouble' ? percent(v) : decimal(v));

/** «↓ 29%» — на сколько изменилось; цвет — стало лучше или хуже. */
function Change({ m }: { m: ProgressMetric }) {
  if (m.trend === null || m.earlier === null || m.recent === null) {
    return <span className="text-xs text-muted">мало данных</span>;
  }
  if (m.trend === 'same' || m.earlier === 0) {
    return <span className="text-sm text-muted">без изменений</span>;
  }
  const change = Math.round((Math.abs(m.recent - m.earlier) / m.earlier) * 100);
  return (
    <span
      className={cn('text-sm font-medium', m.trend === 'better' ? 'text-win' : 'text-loss')}
      title={`Раньше ${format(m.key as Key, m.earlier)}`}
    >
      {m.recent < m.earlier ? '↓' : '↑'} {change}%
    </span>
  );
}

/**
 * Рейтинг одной строкой: «Рейтинг на Chess.com за неделю: 1303 → 1322, +19». Цвет — по тому же
 * правилу, что в подробном прогрессе (±15 — без изменений).
 */
function RatingLine({ m, platform }: { m: ProgressMetric | undefined; platform: Platform | null }) {
  if (!m || !platform || m.earlier === null || m.recent === null) return null;
  const diff = Math.round(m.recent - m.earlier);
  return (
    <p className="text-sm text-stone-700">
      Рейтинг на {PLATFORM_NAME[platform]} за неделю: {Math.round(m.earlier)} →{' '}
      {Math.round(m.recent)}
      {diff !== 0 && (
        <span
          className={cn(
            'font-medium',
            m.trend === 'better' && 'text-win',
            m.trend === 'worse' && 'text-loss',
            m.trend === 'same' && 'text-muted',
          )}
        >
          , {diff > 0 ? '+' : '−'}
          {Math.abs(diff)}
        </span>
      )}
    </p>
  );
}

/** Прогресс: три главных показателя этой недели против прошлых и линия по неделям. */
export function ProgressPanel({
  progress,
  weekly,
  timeClass,
  moreHref,
}: {
  progress: ProgressReport;
  weekly: WeekPoint[];
  timeClass: TimeClass | null;
  moreHref: string;
}) {
  const section = progress.sections.find((s) => s.timeClass === timeClass);
  return (
    <Panel
      icon="bars"
      title="Прогресс"
      aside={
        timeClass && (
          <span className="hidden sm:inline">{TIME_CLASS_LABEL[timeClass]}, последние 7 дней</span>
        )
      }
      more={{ href: moreHref, label: 'Подробно' }}
    >
      {!section ? (
        <NoData>Чтобы сравнивать, нужны партии и за последнюю неделю, и раньше.</NoData>
      ) : (
        <div className="grid gap-4">
          <RatingLine
            m={section.metrics.find((x) => x.key === 'rating')}
            platform={section.ratingPlatform}
          />
          <div className="grid grid-cols-3 divide-x divide-stone-200">
            {METRICS.map(({ key, label, unit }) => {
              const m = section.metrics.find((x) => x.key === key);
              if (!m) return null;
              return (
                <div key={key} className="grid gap-2 px-3 first:pl-0 last:pr-0 sm:px-4">
                  <p className="text-sm text-muted">{label}</p>
                  <div className="flex flex-wrap items-baseline gap-x-2.5">
                    <span className="text-2xl font-semibold">
                      {m.recent === null ? '—' : format(key, m.recent)}
                    </span>
                    <Change m={m} />
                  </div>
                  <p className="-mt-1.5 text-xs text-muted">{unit}</p>
                  <Sparkline
                    values={weekly.map((w) => w[key])}
                    color="var(--color-felt)"
                    label={`${label} ${unit} по неделям`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
}
