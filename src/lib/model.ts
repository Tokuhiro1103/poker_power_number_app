// Shared types/defaults safe to import from client components (no server deps).

export type Band = { min: number; color: string };
export type BandConfig = { bands: Band[]; belowColor: string; emptyColor: string };

export const DEFAULT_BANDS: BandConfig = {
  bands: [
    { min: 20, color: "#4caf50" },
    { min: 10, color: "#f2d33c" },
    { min: 5, color: "#f28c28" },
  ],
  belowColor: "#e5484d",
  emptyColor: "#3a4556",
};

export type QuizSettings = {
  timeLimitEnabled: boolean;
  /** seconds per format; 0 = no limit */
  seconds: Record<"lv1" | "lv2" | "lv3" | "lv4" | "lv5", number>;
  stackMin: number;
  stackMax: number;
  /** category ids; empty = all hands */
  categories: string[];
  anteMode: "both" | "ante" | "noante";
};

export const DEFAULT_SETTINGS: QuizSettings = {
  timeLimitEnabled: true,
  seconds: { lv1: 5, lv2: 7, lv3: 10, lv4: 0, lv5: 0 },
  stackMin: 1,
  stackMax: 15,
  categories: [],
  anteMode: "both",
};

export type TableState = {
  values: Record<string, number>;
  notes: Record<string, string>;
  bandConfig: BandConfig;
};

export function colorFor(value: number | undefined, cfg: BandConfig): string {
  if (value === undefined) return cfg.emptyColor;
  const sorted = [...cfg.bands].sort((a, b) => b.min - a.min);
  return sorted.find((b) => value >= b.min)?.color ?? cfg.belowColor;
}
