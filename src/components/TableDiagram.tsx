import type { Seat } from "@/lib/table";

/** Seats laid out clockwise in action order; the hero is highlighted, those still to act are tinted. */
export default function TableDiagram({ seats, heroIndex }: { seats: Seat[]; heroIndex: number }) {
  const n = seats.length;
  const cx = 150;
  const cy = 90;
  const rx = 115;
  const ry = 62;
  return (
    <svg viewBox="0 0 300 180" role="img" aria-label="テーブル図" className="mx-auto w-full max-w-md">
      <ellipse cx={cx} cy={cy} rx={rx - 10} ry={ry - 8} fill="#1a212c" stroke="#222b38" strokeWidth={3} />
      {seats.map((s, i) => {
        // BB at the bottom, action order running clockwise towards it
        const angle = Math.PI / 2 + ((i - (n - 1)) * 2 * Math.PI) / n;
        const x = cx + rx * Math.cos(angle);
        const y = cy + ry * Math.sin(angle);
        const hero = i === heroIndex;
        const behind = i > heroIndex;
        return (
          <g key={s.name}>
            <circle
              cx={x}
              cy={y}
              r={17}
              fill={hero ? "#5eead4" : behind ? "#7dd3fc" : "#3a4556"}
              stroke={hero ? "#fff" : "none"}
              strokeWidth={2}
            />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill={hero || behind ? "#0b0e14" : "#8b95a5"}>
              {s.name === "BTN/SB" ? "BTN" : s.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
