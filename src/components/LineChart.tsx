type Point = { label: string; value: number };

/** Minimal line chart: one series, value axis starting at 0, first/last labels on the x axis. */
export default function LineChart({
  points,
  max,
  unit,
  title,
}: {
  points: Point[];
  max: number;
  unit: string;
  title: string;
}) {
  const W = 320;
  const H = 140;
  const padL = 34;
  const padR = 8;
  const padT = 10;
  const padB = 22;
  const x = (i: number) =>
    padL + (points.length <= 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (points.length - 1));
  const y = (v: number) => padT + (1 - Math.min(v, max) / max) * (H - padT - padB);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="w-full">
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - padR} y1={y(max * t)} y2={y(max * t)} stroke="var(--color-line)" strokeWidth={1} />
          <text x={padL - 4} y={y(max * t) + 3} textAnchor="end" fontSize={9} fill="var(--color-muted)">
            {+(max * t).toFixed(1)}
            {unit}
          </text>
        </g>
      ))}
      {points.length > 0 && (
        <>
          <path d={path} fill="none" stroke="var(--color-accent)" strokeWidth={2} />
          {points.map((p, i) => (
            <circle key={p.label} cx={x(i)} cy={y(p.value)} r={2.5} fill="var(--color-accent)">
              <title>{`${p.label}: ${+p.value.toFixed(1)}${unit}`}</title>
            </circle>
          ))}
          <text x={padL} y={H - 6} fontSize={9} fill="var(--color-muted)">
            {points[0].label.slice(5)}
          </text>
          <text x={W - padR} y={H - 6} textAnchor="end" fontSize={9} fill="var(--color-muted)">
            {points[points.length - 1].label.slice(5)}
          </text>
        </>
      )}
    </svg>
  );
}
