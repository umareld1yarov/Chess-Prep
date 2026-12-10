import type { WeeklyPlan } from '@chess-prep/engine';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { MistakesCard } from '@/components/report/mistakes-card';
import { ProgressCard, type PlanKey } from '@/components/report/progress-card';
import { ReportView } from '@/components/report/report-view';
import { TiltCard } from '@/components/report/tilt-card';
import { TimeCard } from '@/components/report/time-card';
import type { LoadedReport } from '@/lib/load-report';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { BrilliantPanel } from './brilliant-panel';
import { MissedWinsPanel } from './missed-wins-panel';
import { DETAIL_TITLE, type DetailView } from './views';

/** Показатели прогресса, по которым в плане недели есть задача: «blitz:blunders». */
function planKeys(plan: WeeklyPlan): Set<PlanKey> {
  const keys = new Set<PlanKey>();
  for (const t of plan.tasks) {
    if (t.kind === 'phase') keys.add(`${t.timeClass}:${t.phase}`);
    if (t.kind === 'blunders') keys.add(`${t.timeClass}:blunders`);
    if (t.kind === 'time') keys.add(`${t.timeClass}:timeTrouble`);
    if (t.kind === 'motif') keys.add(`${t.timeClass}:${t.group}`);
  }
  return keys;
}

/** Подробный раздел отчёта: прежние карточки с полными списками и таблицами. */
export function DetailPage({
  view,
  data,
  plan,
  trainHref,
  backHref,
  perspective = 'self',
  after,
}: {
  view: DetailView;
  data: LoadedReport;
  /** План недели — только для своей игры: он подсвечивает строки прогресса. */
  plan?: WeeklyPlan;
  trainHref: string;
  backHref: string;
  perspective?: Perspective;
  /** Под разделом: например, «Тренировка работает?» под прогрессом. */
  after?: ReactNode;
}) {
  const self = perspective === 'self';
  return (
    <div className="grid max-w-5xl gap-6">
      <header className="grid gap-3">
        <Link
          href={backHref}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted hover:text-ink"
        >
          <Icon name="chevron" className="h-4 w-4 rotate-180" />
          {PERSPECTIVE_TEXT[perspective].title}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{DETAIL_TITLE[view]}</h1>
      </header>
      {view === 'mistakes' && (
        <MistakesCard report={data.mistakes} perspective={perspective} trainHref={trainHref} />
      )}
      {view === 'progress' && self && plan && (
        <ProgressCard progress={data.progress} planKeys={planKeys(plan)} />
      )}
      {view === 'time' && <TimeCard time={data.time} perspective={perspective} />}
      {view === 'tilt' && <TiltCard tilt={data.tilt} perspective={perspective} />}
      {view === 'openings' && (
        <ReportView report={data.report} perspective={perspective} {...(self && { trainHref })} />
      )}
      {view === 'wins' && (
        <MissedWinsPanel
          report={data.missedWins}
          perspective={perspective}
          rows={Infinity}
          titleHidden
          {...(self && {
            trainHref: `${trainHref}&focus=convert`,
            convertHref: trainHref.replace('/train?', '/train/convert?'),
          })}
        />
      )}
      {view === 'brilliant' && (
        <BrilliantPanel
          brilliant={data.brilliant}
          perspective={perspective}
          max={Infinity}
          titleHidden
          {...(self && { trainHref: `${trainHref}&focus=sacrifice` })}
        />
      )}
      {after}
    </div>
  );
}
