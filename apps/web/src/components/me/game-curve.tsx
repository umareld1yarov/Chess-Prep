import type { CurveMark, GameCurve } from '@chess-prep/engine';
import { figurine } from '@/lib/figurine';
import { moveLabel, plural } from '@/lib/format';
import { cn } from '@/lib/utils';

const W = 600;
const H = 80;
const WHAT = {
  me: { blunder: 'ваш зевок', mistake: 'ваша ошибка' },
  opponent: { blunder: 'его зевок', mistake: 'его ошибка' },
} as const;

/** Номер ключевого момента на графике: нажатие показывает его доску. */
export interface CurveBadge {
  ply: number;
  label: string;
  good: boolean;
  active: boolean;
}

const markTitle = (m: CurveMark) =>
  `${moveLabel(m.ply + 1, figurine(m.san))} — ${WHAT[m.side][m.kind]}`;

/**
 * Ход партии одной линией: выше середины — перевес у вас, ниже — у соперника. Точки — ошибки
 * и зевки: ваши красные, соперника серые; зевок — закрашенная точка, ошибка — кольцо.
 */
export function GameCurveChart({
  curve,
  id,
  badges = [],
  onBadge,
}: {
  curve: GameCurve;
  id: string;
  /** Ключевые моменты партии номерами поверх точек. */
  badges?: CurveBadge[];
  onBadge?: (ply: number) => void;
}) {
  const { points, marks } = curve;
  const last = Math.max(1, points.length - 1);
  const x = (i: number) => (i / last) * W;
  const y = (v: number) => (1 - v) * H;
  const line = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(v)}`).join(' ');
  const area = `${line} L${x(points.length - 1)},${H / 2} L0,${H / 2} Z`;
  const clip = (half: 'top' | 'bottom') => `curve-${half}-${id}`;
  const moves = Math.ceil(points.length / 2);

  return (
    <figure className="grid gap-1.5">
      <div className="relative h-20">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden
        >
          <defs>
            <clipPath id={clip('top')}>
              <rect x="0" y="0" width={W} height={H / 2} />
            </clipPath>
            <clipPath id={clip('bottom')}>
              <rect x="0" y={H / 2} width={W} height={H / 2} />
            </clipPath>
          </defs>
          <path d={area} className="fill-win/15" clipPath={`url(#${clip('top')})`} />
          <path d={area} className="fill-loss/15" clipPath={`url(#${clip('bottom')})`} />
          <line
            x1="0"
            x2={W}
            y1={H / 2}
            y2={H / 2}
            className="stroke-stone-300"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={line}
            fill="none"
            className="stroke-stone-600"
            strokeWidth="1.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {marks.map((m) => (
          <span
            key={`${m.side}-${m.ply}`}
            title={markTitle(m)}
            className={cn(
              'absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2',
              m.side === 'me' ? 'border-loss' : 'border-stone-500',
              m.kind === 'blunder' && (m.side === 'me' ? 'bg-loss' : 'bg-stone-500'),
              m.kind === 'mistake' && 'bg-sheet',
            )}
            style={{
              left: `${(m.ply / last) * 100}%`,
              top: `${(1 - (points[m.ply] ?? 0.5)) * 100}%`,
            }}
          />
        ))}
        {badges.map((b) => (
          <button
            key={b.ply}
            type="button"
            onClick={() => onBadge?.(b.ply)}
            aria-label={`Момент ${b.label}`}
            aria-pressed={b.active}
            className={cn(
              'absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[11px] font-semibold tabular-nums transition-transform',
              b.active
                ? 'scale-110 border-ink bg-ink text-sheet'
                : b.good
                  ? 'border-win bg-sheet text-win hover:scale-110'
                  : 'border-loss bg-sheet text-loss hover:scale-110',
            )}
            style={{
              left: `${(b.ply / last) * 100}%`,
              top: `${(1 - (points[b.ply] ?? 0.5)) * 100}%`,
            }}
          >
            {b.label}
          </button>
        ))}
      </div>
      {marks.length > 0 && (
        <p className="sr-only">Ошибки по ходу партии: {marks.map(markTitle).join('; ')}.</p>
      )}
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>Ход партии: выше середины — перевес у вас</span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-loss" /> ваши ошибки
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-stone-500" /> соперника
        </span>
        <span className="ml-auto">
          {moves} {plural(moves, ['ход', 'хода', 'ходов'])}
        </span>
      </figcaption>
    </figure>
  );
}
