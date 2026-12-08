import type { PlanTask, WeeklyPlan } from '@chess-prep/engine';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EvidenceLinks } from './evidence-links';
import { taskText } from './plan-task-text';

const DAY_MS = 24 * 60 * 60 * 1000;

/** «7–13 декабря» — текущая неделя с понедельника. */
function weekRange(now: number): string {
  const day = (new Date(now).getDay() + 6) % 7;
  const monday = now - day * DAY_MS;
  const sunday = monday + 6 * DAY_MS;
  const dm = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
  const d = new Intl.DateTimeFormat('ru-RU', { day: 'numeric' });
  const sameMonth = new Date(monday).getMonth() === new Date(sunday).getMonth();
  return `${sameMonth ? d.format(monday) : dm.format(monday)}–${dm.format(sunday)}`;
}

function Task({ task, trainHref }: { task: PlanTask; trainHref: string }) {
  const text = taskText(task);
  const href =
    text.focus === 'all' ? trainHref : text.focus ? `${trainHref}&focus=${text.focus}` : null;
  return (
    <li className="grid grid-cols-[14px_1fr] gap-x-3 gap-y-1.5 border-t border-stone-200 py-4 first:border-t-0 first:pt-1">
      <span aria-hidden className="mt-[7px] h-3 w-3 rounded-[3px] bg-felt" />
      <h3 className="text-base font-semibold">{text.title}</h3>
      <p className="col-start-2 text-sm leading-relaxed">{text.todo}</p>
      <p className="col-start-2 text-sm text-muted">{text.why}</p>
      <div className="col-start-2 mt-1 flex flex-wrap items-center gap-3">
        {href && text.linkLabel && (
          <Link
            href={href}
            className="rounded-lg bg-felt px-3.5 py-1.5 text-sm font-medium text-white hover:bg-felt-dark"
          >
            {text.linkLabel}
          </Link>
        )}
        {task.kind !== 'daily' && <EvidenceLinks examples={task.examples} />}
      </div>
    </li>
  );
}

/** План на неделю: 3–4 задачи по самым заметным слабостям, у каждой — цифры и партии. */
export function WeeklyPlanCard({
  plan,
  trainHref,
  now,
}: {
  plan: WeeklyPlan;
  trainHref: string;
  now: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>План на {weekRange(now)}</CardTitle>
        <CardDescription>Сначала то, что сильнее всего стоит вам очков.</CardDescription>
      </CardHeader>
      <CardContent>
        {plan.tasks.length === 0 ? (
          <p className="text-sm text-muted">
            {plan.analyzedGames === 0
              ? 'Чтобы составить план, нужны партии, разобранные движком. Загляните позже.'
              : 'Явных слабостей пока не видно — данных мало. Сыграйте ещё партий, и план появится.'}
          </p>
        ) : (
          <ul>
            {plan.tasks.map((task, i) => (
              <Task key={`${task.kind}-${i}`} task={task} trainHref={trainHref} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
