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

function Task({ task, index, trainHref }: { task: PlanTask; index: number; trainHref: string }) {
  const text = taskText(task);
  const href =
    text.focus === 'all' ? trainHref : text.focus ? `${trainHref}&focus=${text.focus}` : null;
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-x-2 gap-y-1">
      <span className="row-span-4 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
        {index + 1}
      </span>
      <h3 className="font-medium">{text.title}</h3>
      <p className="text-sm text-muted">{text.why}</p>
      <p className="text-sm">{text.todo}</p>
      <div className="flex flex-wrap items-center gap-3">
        {href && text.linkLabel && (
          <Link
            href={href}
            className="rounded-lg bg-ink px-3 py-1.5 text-sm text-white hover:bg-stone-700"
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
    <Card className="border-ink/20">
      <CardHeader>
        <CardTitle>План на неделю · {weekRange(now)}</CardTitle>
        <CardDescription>
          Составлен по вашим партиям: сначала то, что сильнее всего стоит вам очков. Новые партии —
          новый план.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {plan.tasks.length === 0 ? (
          <p className="text-sm text-muted">
            {plan.analyzedGames === 0
              ? 'Чтобы составить план, нужны партии, разобранные движком. Загляните позже.'
              : 'Явных слабостей пока не видно — данных мало. Сыграйте ещё партий, и план появится.'}
          </p>
        ) : (
          <ol className="grid gap-5">
            {plan.tasks.map((task, i) => (
              <Task key={`${task.kind}-${i}`} task={task} index={i} trainHref={trainHref} />
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
