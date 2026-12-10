import type { MotifGroup, PlanTask, WeeklyPlan } from '@chess-prep/engine';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { taskText } from '@/components/report/plan-task-text';
import { figurineText } from '@/lib/figurine';
import { plural } from '@/lib/format';
import { cn } from '@/lib/utils';
import { NoData, Panel } from './panel';
import type { DetailView } from './views';

const DAY_MS = 24 * 60 * 60 * 1000;

/** «7–13 декабря» — текущая неделя с понедельника. */
export function weekRange(now: number): string {
  const day = (new Date(now).getDay() + 6) % 7;
  const monday = now - day * DAY_MS;
  const sunday = monday + 6 * DAY_MS;
  const dm = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
  const d = new Intl.DateTimeFormat('ru-RU', { day: 'numeric' });
  const sameMonth = new Date(monday).getMonth() === new Date(sunday).getMonth();
  return `${sameMonth ? d.format(monday) : dm.format(monday)}–${dm.format(sunday)}`;
}

/** Задача без позиций для тренировки ведёт к подробностям: партиям дебюта или тильту. */
const DETAIL: Partial<Record<PlanTask['kind'], DetailView>> = { opening: 'openings', tilt: 'tilt' };

function Task({
  task,
  index,
  trainHref,
  detailHref,
  extra,
}: {
  task: PlanTask;
  /** Под задачей: пример главной ошибки. */
  extra?: ReactNode;
  /** Номер по важности: первая задача стоит больше всего очков. */
  index: number;
  trainHref: string;
  detailHref: (view: DetailView) => string;
}) {
  const raw = taskText(task);
  // Линия дебюта без названия и ход в тексте задачи — фигурками, как везде.
  const text = {
    ...raw,
    title: figurineText(raw.title),
    stat: figurineText(raw.stat),
    why: figurineText(raw.why),
    todo: figurineText(raw.todo),
  };
  const detail = DETAIL[task.kind];
  const href = text.focus
    ? text.focus === 'all'
      ? trainHref
      : `${trainHref}&focus=${text.focus}`
    : detail && detailHref(detail);
  return (
    <li className="grid grid-cols-[20px_1fr] items-center gap-x-3 py-3 @sm:grid-cols-[20px_1fr_auto]">
      <span
        className={cn(
          'self-start pt-0.5 text-sm tabular-nums',
          index === 1 ? 'font-semibold text-felt' : 'text-muted',
        )}
      >
        {index}
      </span>
      <div className="grid gap-0.5">
        <h3 className="text-[15px] font-medium">{text.title}</h3>
        <p className="text-sm font-medium text-stone-700 tabular-nums">{text.stat}</p>
        <details className="text-sm text-muted">
          <summary className="w-fit cursor-pointer text-xs select-none hover:text-stone-700">
            Почему и что делать
          </summary>
          <p className="mt-1">{text.why}</p>
          <p className="mt-1">{text.todo}</p>
        </details>
      </div>
      {href && (
        <Link
          href={href}
          className="col-start-2 mt-2 inline-flex w-fit items-center gap-0.5 rounded-md border border-stone-200 px-3 py-1.5 text-sm font-medium whitespace-nowrap hover:bg-stone-50 @sm:col-start-auto @sm:mt-0"
        >
          {text.focus ? 'Тренировать' : 'Партии'}
          <Icon name="chevron" className="h-4 w-4" />
        </Link>
      )}
      {extra && <div className="col-start-2 @sm:col-span-2">{extra}</div>}
    </li>
  );
}

/** План на неделю: 3–4 задачи по самым заметным слабостям, по убыванию важности. */
export function PlanPanel({
  plan,
  now,
  trainHref,
  detailHref,
  habit,
}: {
  plan: WeeklyPlan;
  now: number;
  /** Пример главной ошибки — под задачей её темы (раньше отдельная карточка). */
  habit?: { group: MotifGroup | null; example: ReactNode };
  trainHref: string;
  detailHref: (view: DetailView) => string;
}) {
  const n = plan.tasks.length;
  return (
    <Panel
      icon="calendar"
      title={`План на ${weekRange(now)}`}
      aside={
        n > 0 && (
          <span className="text-xs">
            {n} {plural(n, ['задача', 'задачи', 'задач'])}
          </span>
        )
      }
    >
      {n === 0 ? (
        <NoData>
          {plan.analyzedGames === 0
            ? 'Чтобы составить план, нужны партии, разобранные движком: Stockfish разбирает их в «Моей игре» на вашем устройстве.'
            : 'Явных слабостей пока не видно — данных мало. Сыграйте ещё партий, и план появится.'}
        </NoData>
      ) : (
        <ul className="@container -my-3 divide-y divide-stone-200">
          {plan.tasks.map((task, i) => (
            <Task
              key={`${task.kind}-${i}`}
              task={task}
              index={i + 1}
              trainHref={trainHref}
              detailHref={detailHref}
              {...(habit &&
                task.kind === 'motif' &&
                task.group === habit.group && { extra: habit.example })}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}
