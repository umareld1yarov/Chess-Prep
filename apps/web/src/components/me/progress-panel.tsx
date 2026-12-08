import type { ProgressMetric, ProgressReport, TimeClass, WeekPoint } from '@chess-prep/engine';
import { percent, TIME_CLASS_LABEL } from '@/lib/format';
import { cn } from '@/lib/utils';
import { NoData, Panel } from './panel';
import { Sparkline } from './sparkline';

type Key = 'blunders' | 'errors' | 'timeTrouble';

const METRICS: { key: Key; label: string; unit: string; color: string }[] = [
  { key: 'blunders', label: 'Зевки', unit: 'за партию', color: '#3ecf8e' },
  { key: 'errors', label: 'Ошибки', unit: 'за партию', color: '#4d8dff' },
  { key: 'timeTrouble', label: 'Цейтноты', unit: 'партий', color: '#9285ff' },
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
          <span className="hidden sm:inline">{TIME_CLASS_LABEL[timeClass]}, эта неделя</span>
        )
      }
      more={{ href: moreHref, label: 'Подробно' }}
    >
      {!section ? (
        <NoData>Чтобы сравнивать, нужны партии и за последнюю неделю, и раньше.</NoData>
      ) : (
        <div className="grid grid-cols-3 divide-x divide-stone-200">
          {METRICS.map(({ key, label, unit, color }) => {
            const m = section.metrics.find((x) => x.key === key);
            if (!m) return null;
            return (
              <div key={key} className="grid gap-2 px-3 first:pl-0 last:pr-0 sm:px-4">
                <p className="text-sm text-muted">{label}</p>
                <div className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="text-3xl font-semibold tracking-tight">
                    {m.recent === null ? '—' : format(key, m.recent)}
                  </span>
                  <Change m={m} />
                </div>
                <p className="-mt-1.5 text-xs text-muted">{unit}</p>
                <Sparkline
                  values={weekly.map((w) => w[key])}
                  color={color}
                  label={`${label} ${unit} по неделям`}
                />
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
