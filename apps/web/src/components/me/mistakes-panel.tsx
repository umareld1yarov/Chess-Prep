import type { GamePhase, MistakeReport, MistakeSection } from '@chess-prep/engine';
import { IgnoredThreats } from '@/components/report/ignored-threats';
import { moveUrl, KIND_LABEL } from '@/components/report/mistake-row';
import { figurine } from '@/lib/figurine';
import { formatDate, gamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import { MOTIF_HEADLINE } from '@/lib/motif-text';
import type { Perspective } from '@/lib/perspective';
import { MiniBoard } from './mini-board';
import { NoData, Panel } from './panel';

const PHASES: { phase: GamePhase; label: string; color: string }[] = [
  { phase: 'opening', label: 'Дебют', color: 'var(--color-felt)' },
  { phase: 'middlegame', label: 'Середина партии', color: 'var(--color-chart-2)' },
  { phase: 'endgame', label: 'Эндшпиль', color: 'var(--color-stone-300)' },
];

/** Кольцо: доля ошибок и зевков по фазам партии. */
function Donut({ shares }: { shares: number[] }) {
  const R = 40;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0 -rotate-90" aria-hidden>
      <circle cx="50" cy="50" r={R} fill="none" stroke="var(--color-stone-100)" strokeWidth="12" />
      {PHASES.map(({ phase, color }, i) => {
        const len = (shares[i] ?? 0) * C;
        const dash = (
          <circle
            key={phase}
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
            strokeDashoffset={-offset}
          />
        );
        offset += len;
        return dash;
      })}
    </svg>
  );
}

function Phases({ section: s }: { section: MistakeSection }) {
  const total = s.phases.reduce((n, p) => n + p.errors, 0);
  if (total === 0) return <NoData>Ошибок и зевков в разобранных партиях не нашли.</NoData>;
  const shares = PHASES.map(
    ({ phase }) => (s.phases.find((p) => p.phase === phase)?.errors ?? 0) / total,
  );
  return (
    <div className="flex items-center gap-5">
      <Donut shares={shares} />
      <ul className="grid flex-1 gap-3 text-sm">
        {PHASES.map(({ phase, label, color }, i) => (
          <li key={phase} className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
            <span
              className={`whitespace-nowrap ${s.weakPhase === phase ? 'font-medium' : 'text-stone-700'}`}
            >
              {label}
            </span>
            <span className="ml-auto font-semibold">{Math.round((shares[i] ?? 0) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Worst({ section: s }: { section: MistakeSection }) {
  return (
    <ol className="grid gap-2">
      {s.worst.slice(0, 3).map((m) => (
        <li key={`${m.gameId}-${m.ply}`}>
          <a
            href={moveUrl(m)}
            target="_blank"
            rel="noreferrer"
            className="-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-stone-50"
          >
            <MiniBoard fen={m.fenBefore} orientation={m.color} />
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate text-sm font-medium">{MOTIF_HEADLINE[m.motif.type]}</span>
              <span className="text-xs text-muted">
                {figurine(`${m.moveNumber}${m.color === 'white' ? '.' : '…'} ${m.san}`)},{' '}
                {formatDate(m.playedAt)}
              </span>
            </span>
            <span
              className={`ml-auto text-sm font-medium ${m.kind === 'blunder' ? 'text-loss' : 'text-amber-700'}`}
            >
              {KIND_LABEL[m.kind]}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Ошибки: в какой фазе партии и три самые дорогие — со ссылками на ход в партии. */
export function MistakesPanel({
  report,
  moreHref,
  perspective = 'self',
}: {
  report: MistakeReport;
  moreHref: string;
  perspective?: Perspective;
}) {
  const s = report.sections.find((x) => !x.insufficientData) ?? report.sections[0];
  return (
    <Panel
      icon="alert"
      iconClass="text-loss"
      title="Ошибки"
      aside={
        s && (
          <span className="hidden sm:inline">
            {TIME_CLASS_LABEL[s.timeClass]}, {gamesLabel(s.analyzedGames)}
          </span>
        )
      }
      more={{ href: moreHref, label: 'Смотреть все' }}
    >
      {!s ? (
        <NoData>Партии ещё не разобраны движком — ошибки появятся здесь после разбора.</NoData>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 md:divide-x md:divide-stone-200">
          <div className="grid content-start gap-3 md:pr-6">
            <h3 className="text-sm text-muted">
              {perspective === 'self' ? 'Где ошибаетесь' : 'Где ошибается'}
            </h3>
            <Phases section={s} />
            <IgnoredThreats section={s} perspective={perspective} />
          </div>
          <div className="grid content-start gap-3 md:pl-6">
            <h3 className="text-sm text-muted">Самые дорогие ошибки</h3>
            <Worst section={s} />
          </div>
        </div>
      )}
    </Panel>
  );
}
