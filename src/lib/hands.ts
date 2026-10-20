export const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"] as const;

export type Hand = string;

/** Hand label for grid cell (row, col): pairs on diagonal, suited above, offsuit below. */
export function handAt(row: number, col: number): Hand {
  const r = RANKS[row];
  const c = RANKS[col];
  if (row === col) return r + c;
  return row < col ? `${r}${c}s` : `${c}${r}o`;
}

export const GRID: Hand[][] = RANKS.map((_, r) => RANKS.map((_, c) => handAt(r, c)));
export const ALL_HANDS: Hand[] = GRID.flat();

export function isPair(h: Hand) {
  return h.length === 2;
}
export function isSuited(h: Hand) {
  return h.endsWith("s");
}
export function isOffsuit(h: Hand) {
  return h.endsWith("o");
}
export function rankIndex(ch: string) {
  return RANKS.indexOf(ch as (typeof RANKS)[number]);
}

export type Category = {
  id: string;
  label: string;
  test: (h: Hand) => boolean;
};

const hasRank = (h: Hand, r: string) => !isPair(h) && h[0] === r;

export const CATEGORIES: Category[] = [
  { id: "all", label: "すべて", test: () => true },
  { id: "pair", label: "ペア", test: isPair },
  { id: "Ax", label: "Ax", test: (h) => hasRank(h, "A") },
  { id: "Kx", label: "Kx", test: (h) => hasRank(h, "K") },
  { id: "Qx", label: "Qx", test: (h) => hasRank(h, "Q") },
  { id: "Jx", label: "Jx", test: (h) => hasRank(h, "J") },
  { id: "Tx", label: "Tx", test: (h) => hasRank(h, "T") },
  { id: "suited", label: "スーテッド", test: isSuited },
  { id: "offsuit", label: "オフスート", test: isOffsuit },
  {
    id: "sc",
    label: "スーテッドコネクター",
    test: (h) => isSuited(h) && rankIndex(h[1]) - rankIndex(h[0]) === 1,
  },
];
