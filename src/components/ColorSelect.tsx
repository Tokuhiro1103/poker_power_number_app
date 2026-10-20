"use client";

import { useEffect, useRef, useState } from "react";

export const PALETTE = [
  { name: "緑", color: "#4caf50" },
  { name: "黄緑", color: "#a3d94a" },
  { name: "黄", color: "#f2d33c" },
  { name: "オレンジ", color: "#f28c28" },
  { name: "赤", color: "#e5484d" },
  { name: "ピンク", color: "#f472b6" },
  { name: "紫", color: "#9b6ddf" },
  { name: "青", color: "#4a90e2" },
  { name: "水色", color: "#5ac8e8" },
  { name: "グレー", color: "#9aa0a6" },
  { name: "ダークグレー", color: "#3a4556" },
  { name: "白", color: "#f3f4f6" },
];

function Dot({ color }: { color: string }) {
  return <span className="size-4 shrink-0 rounded-full border border-white/20" style={{ background: color }} />;
}

/** Dropdown whose options show a colour chip next to the name (a native <select> can't). */
export default function ColorSelect({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = PALETTE.find((p) => p.color === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-w-32 items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm transition hover:border-accent/60"
      >
        <Dot color={value} />
        <span>{current?.name ?? "カスタム"}</span>
        <span className="ml-auto text-muted">▾</span>
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute left-0 top-[calc(100%+4px)] z-10 max-h-64 min-w-full overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-xl shadow-black/40"
        >
          {PALETTE.map((p) => (
            <li key={p.color} role="option" aria-selected={p.color === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(p.color);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-2 ${
                  p.color === value ? "bg-surface-2 text-accent" : ""
                }`}
              >
                <Dot color={p.color} />
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
