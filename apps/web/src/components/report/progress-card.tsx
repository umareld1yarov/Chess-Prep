import {
  MOTIF_GROUPS,
  PROGRESS_BASELINE_DAYS,
  PROGRESS_MIN_ANALYZED,
  PROGRESS_WINDOW_DAYS,
  type ProgressKey,
  type ProgressMetric,
  type ProgressReport,
  type ProgressSection,
  type Platform,
  type TimeClass,
  type Trend,
} from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, gamesLabel, ofGamesLabel, percent, TIME_CLASS_LABEL } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Задача плана недели: контроль времени и показатель. */
export type PlanKey = `${TimeClass}:${ProgressKey}`;

const LABEL: Record<ProgressKey, string> = {
  rating: 'Рейтинг',
  blunders: 'Зевков на 100 ходов',
  errors: 'Ошибок и зевков на 100 ходов',
  opening: 'Ошибок в дебюте на 100 ходов',
  middlegame: 'Ошибок в миттельшпиле на 100 ходов',
  endgame: 'Ошибок в эндшпиле на 100 ходов',
  hanging: 'Фигур без защиты на 100 ходов',
  tactics: 'Вилок и связок на 100 ходов',
  mate: 'Ошибок с матом на 100 ходов',
  timeTrouble: 'Партий с цейтнотом',
};

const PLATFORM: Record<Platform, string> = { lichess: 'Lichess', chesscom: 'Chess.com' };

const MOTIF_KEYS: ReadonlySet<ProgressKey> = new Set(MOTIF_GROUPS);

const TREND: Record<Trend, { text: string; className: string }> = {
  better: { text: 'лучше', className: 'bg-green-100 text-green-800' },
  worse: { text: 'хуже', className: 'bg-red-100 text-red-800' },
  same: { text: 'без изменений', className: 'bg-stone-200 text-stone-700' },
};

function value(m: ProgressMetric, v: number | null): string {
  if (v === null) return '—';
  if (m.key === 'rating') return String(Math.round(v));
  return m.key === 'timeTrouble' ? percent(v) : v.toFixed(1).replace('.', ',');
}

function Row({
  m,
  inPlan,
  platform,
}: {
  m: ProgressMetric;
  inPlan: boolean;
  platform: Platform | null;
}) {
  const arrow = m.trend === null || m.trend === 'same' ? '' : m.trend === 'better' ? ' ✓' : ' !';
  return (
    <tr className={cn('border-t border-stone-200', inPlan && 'bg-amber-50')}>
      <td className="py-1.5 pr-3">
        {LABEL[m.key]}
        {m.key === 'rating' && platform && ` на ${PLATFORM[platform]}`}
        {inPlan && <span className="ml-2 text-xs text-amber-800">задача недели</span>}
      </td>
      <td className="px-3 text-right tabular-nums text-muted">{value(m, m.earlier)}</td>
      <td className="px-3 text-right font-medium tabular-nums">{value(m, m.recent)}</td>
      <td className="pl-3">
        {m.trend === null ? (
          <span className="text-xs text-muted">мало данных</span>
        ) : (
          <span className={cn('rounded px-1.5 py-0.5 text-xs', TREND[m.trend].className)}>
            {TREND[m.trend].text}
            {arrow}
          </span>
        )}
      </td>
    </tr>
  );
}

const periodText = (p: ProgressSection['earlier']) =>
  `${gamesLabel(p.games)}, разобрано ${p.analyzedGames}`;

function Section({ s, planKeys }: { s: ProgressSection; planKeys: ReadonlySet<PlanKey> }) {
  const few =
    s.earlier.analyzedGames < PROGRESS_MIN_ANALYZED ||
    s.recent.analyzedGames < PROGRESS_MIN_ANALYZED;
  return (
    <div className="grid gap-2 overflow-x-auto">
      <h3 className="font-medium">{TIME_CLASS_LABEL[s.timeClass]}</h3>
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="pb-1 font-normal" />
            <th className="px-3 pb-1 text-right font-normal">
              {PROGRESS_BASELINE_DAYS / 7} недели до
              <br />
              {periodText(s.earlier)}
            </th>
            <th className="px-3 pb-1 text-right font-normal">
              Последние {PROGRESS_WINDOW_DAYS} дней
              <br />
              {periodText(s.recent)}
            </th>
            <th className="pb-1" />
          </tr>
        </thead>
        <tbody>
          {s.metrics
            .map((m) => ({ m, inPlan: planKeys.has(`${s.timeClass}:${m.key}`) }))
            // Темы ошибок — только та, что в плане недели: иначе таблица разрастается.
            .filter(({ m, inPlan }) => inPlan || !MOTIF_KEYS.has(m.key))
            .map(({ m, inPlan }) => (
              <Row key={m.key} m={m} inPlan={inPlan} platform={s.ratingPlatform} />
            ))}
        </tbody>
      </table>
      {few && (
        <p className="text-xs text-muted">
          Для сравнения ошибок нужно от {ofGamesLabel(PROGRESS_MIN_ANALYZED)}, разобранных движком,
          в каждом периоде. Нажмите «Обновить разбор», чтобы разобрать больше партий.
        </p>
      )}
    </div>
  );
}

/** Прогресс: те же показатели за последнюю неделю и раньше — стало ли лучше. */
export function ProgressCard({
  progress,
  planKeys,
}: {
  progress: ProgressReport;
  /** Показатели, по которым есть задача в плане недели. */
  planKeys: ReadonlySet<PlanKey>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Прогресс: стало ли лучше</CardTitle>
        <CardDescription>
          Последние {PROGRESS_WINDOW_DAYS} дней (с {formatDate(progress.since)}) против{' '}
          {PROGRESS_BASELINE_DAYS / 7} недель до этого. «Лучше» и «хуже» ставим, только когда
          разница больше случайного разброса для такого числа партий, иначе — «без изменений».
          Ошибки считаем на 100 своих ходов, чтобы длина партий не влияла.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {progress.sections.length === 0 ? (
          <p className="text-sm text-muted">
            Чтобы сравнивать, нужны партии и за последнюю неделю, и раньше.
          </p>
        ) : (
          progress.sections.map((s) => <Section key={s.timeClass} s={s} planKeys={planKeys} />)
        )}
      </CardContent>
    </Card>
  );
}
