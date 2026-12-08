import { useId } from 'react';

/**
 * Линия по неделям с заливкой под ней. Пропуски (null — мало партий за неделю) не рисуем,
 * линия соединяет соседние известные точки. Меньше двух точек — графика нет.
 */
export function Sparkline({
  values,
  color,
  label,
}: {
  values: (number | null)[];
  color: string;
  label: string;
}) {
  const id = useId();
  const points = values
    .map((v, i) => (v === null ? null : { i, v }))
    .filter((p): p is { i: number; v: number } => p !== null);
  const first = points[0];
  const last = points.at(-1);
  if (points.length < 2 || !first || !last) return <div className="h-12" />;

  const W = 160;
  const H = 48;
  const max = Math.max(...points.map((p) => p.v));
  const min = Math.min(...points.map((p) => p.v));
  const span = max - min || 1;
  // Ось — от первой недели с данными до последней: пустые недели в начале не сжимают линию.
  const x = (i: number) => ((i - first.i) / Math.max(1, last.i - first.i)) * W;
  const y = (v: number) => 6 + (1 - (v - min) / span) * (H - 12);
  const line = points.map((p, k) => `${k === 0 ? 'M' : 'L'}${x(p.i)},${y(p.v)}`).join(' ');
  const area = `${line} L${x(last.i)},${H} L${x(first.i)},${H} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-12 w-full" preserveAspectRatio="none" role="img">
      <title>{label}</title>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.12" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
