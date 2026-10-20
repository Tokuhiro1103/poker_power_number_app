export type CellProps = {
  hand: string;
  value?: number;
  color: string;
  /** currently selected / focused */
  sel?: boolean;
  /** de-emphasised */
  dim?: boolean;
  /** highlighted (e.g. can go all-in) */
  lit?: boolean;
  /** keep the number hidden (flash-card mode) */
  hideValue?: boolean;
  onClick?: () => void;
};

/** Light text on dark fills, dark text on light ones (hex colours only). */
function inkFor(color: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return "text-neutral-900";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum < 0.5 ? "text-neutral-200" : "text-neutral-900";
}

export default function HandCell({ hand, value, color, sel, dim, lit, hideValue, onClick }: CellProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ background: color }}
      className={[
        "flex aspect-square min-w-0 flex-col items-center justify-center overflow-hidden rounded-[3px] leading-none transition",
        inkFor(color),
        onClick ? "hover:brightness-110" : "cursor-default",
        dim ? "opacity-20" : "",
        sel ? "ring-2 ring-white" : "",
        lit ? "ring-2 ring-inset ring-white" : "",
      ].join(" ")}
    >
      <span className="text-[clamp(7px,1.9vw,12px)] opacity-70 sm:text-[11px]">{hand}</span>
      <span className={`text-[clamp(9px,2.6vw,16px)] font-bold sm:text-sm ${hideValue ? "invisible" : ""}`}>
        {value ?? ""}
      </span>
    </button>
  );
}

export function HandGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-13 gap-[2px] select-none">{children}</div>;
}
