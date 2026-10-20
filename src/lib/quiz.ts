import { ALL_HANDS, CATEGORIES } from "./hands";
import type { QuizSettings } from "./model";
import { MAX_SEATS, mValue, seatsFor, shouldShove, type Seat } from "./table";

export type Format = "lv1" | "lv2" | "lv3" | "lv4" | "lv5";

export const FORMAT_INFO: Record<Format, { label: string; desc: string }> = {
  lv1: { label: "Lv1 数値当て", desc: "ハンドのパワーナンバーを答える" },
  lv2: { label: "Lv2 M値計算", desc: "スタックとアンティからMを答える" },
  lv3: { label: "Lv3 本番形式", desc: "オールイン / フォールドを答える" },
  lv4: { label: "逆引き", desc: "オールインできる最弱のハンドを選ぶ" },
  lv5: { label: "グリッド塗り", desc: "オールインできるハンドを全部選ぶ" },
};

export const FORMATS = Object.keys(FORMAT_INFO) as Format[];

export type Question = {
  format: Format;
  /** "-" for formats that are not about a single hand */
  hand: string;
  power: number;
  stackBb: number;
  ante: boolean;
  seated: number;
  seats: Seat[];
  /** index into `seats` of the hero */
  heroIndex: number;
  behind: number;
  m: number;
  /** M x behind: hands with power >= threshold can go all-in */
  threshold: number;
  /** canonical answer: number string for lv1/lv2, "allin" | "fold" for lv3, "" for lv4/lv5 (judged by grid) */
  correct: string;
};

export type PickOptions = {
  /** hands whose spaced-repetition date has come */
  due?: string[];
  /** ask exactly this hand (session retry) */
  forceHand?: string;
};

const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

export function eligibleHands(values: Record<string, number>, s: QuizSettings): string[] {
  const tests = s.categories.length
    ? CATEGORIES.filter((c) => s.categories.includes(c.id)).map((c) => c.test)
    : [() => true];
  return ALL_HANDS.filter((h) => values[h] !== undefined && tests.some((t) => t(h)));
}

function situation(s: QuizSettings) {
  const stackBb = randInt(s.stackMin, s.stackMax);
  const ante = s.anteMode === "both" ? Math.random() < 0.5 : s.anteMode === "ante";
  // BB has nobody behind, so it is never asked
  const seated = randInt(2, MAX_SEATS);
  return withSeats(stackBb, ante, seated, randInt(0, seated - 2));
}

function withSeats(stackBb: number, ante: boolean, seated: number, heroIndex: number) {
  const seats = seatsFor(seated);
  const behind = seats[heroIndex].behind;
  const m = mValue(stackBb, ante);
  return { stackBb, ante, seated, seats, heroIndex, behind, m, threshold: m * behind };
}

function build(format: Format, hand: string, values: Record<string, number>, s: QuizSettings): Question {
  const sit = situation(s);
  const power = values[hand];
  let correct: string;
  if (format === "lv1") correct = String(power);
  else if (format === "lv2") correct = String(sit.m);
  else correct = shouldShove(sit.m, sit.behind, power) ? "allin" : "fold";
  return { format, hand, power, ...sit, correct };
}

/**
 * Lv3 leans towards borderline spots (M x behind close to the power number),
 * and deliberately produces exact ties some of the time.
 */
function buildLv3(pickHand: () => string, values: Record<string, number>, s: QuizSettings): Question {
  const candidates = Array.from({ length: 24 }, () => build("lv3", pickHand(), values, s));
  const gap = (q: Question) => Math.abs(q.threshold - q.power);
  const r = Math.random();
  if (r < 0.15) {
    const tie = candidates.find((q) => gap(q) === 0);
    if (tie) return tie;
  }
  if (r < 0.6) return candidates.reduce((a, b) => (gap(b) < gap(a) ? b : a));
  return candidates[0];
}

/** Situation for reverse lookup / grid fill: at least one filled hand must reach the threshold. */
function buildSituationOnly(format: Format, values: Record<string, number>, s: QuizSettings): Question {
  const max = Math.max(...Object.values(values));
  let sit = situation(s);
  for (let i = 0; i < 100 && sit.threshold > max; i++) sit = situation(s);
  if (sit.threshold > max) sit = { ...sit, threshold: max };
  return { format, hand: "-", power: 0, ...sit, correct: "" };
}

export function makeQuestion(
  format: Format,
  values: Record<string, number>,
  s: QuizSettings,
  opts: PickOptions = {},
): Question | null {
  if (!Object.keys(values).length) return null;
  if (format === "lv4" || format === "lv5") return buildSituationOnly(format, values, s);

  const hands = eligibleHands(values, s);
  if (!hands.length) return null;
  const due = (opts.due ?? []).filter((h) => hands.includes(h));
  const pickHand = () => {
    if (opts.forceHand && values[opts.forceHand] !== undefined) return opts.forceHand;
    if (due.length && Math.random() < 0.7) return pick(due);
    return pick(hands);
  };
  return format === "lv3" ? buildLv3(pickHand, values, s) : build(format, pickHand(), values, s);
}

/** Rebuild a past question (for review mode) from its stored answer row. */
export function rebuildQuestion(
  row: { format: Format; hand: string; stackBb: number; ante: boolean; seated: number; position: string },
  values: Record<string, number>,
): Question | null {
  const power = values[row.hand];
  if (power === undefined) return null;
  const seats = seatsFor(row.seated);
  const heroIndex = seats.findIndex((x) => x.name === row.position);
  if (heroIndex < 0 || heroIndex === seats.length - 1) return null;
  const sit = withSeats(row.stackBb, row.ante, row.seated, heroIndex);
  let correct: string;
  if (row.format === "lv1") correct = String(power);
  else if (row.format === "lv2") correct = String(sit.m);
  else correct = shouldShove(sit.m, sit.behind, power) ? "allin" : "fold";
  return { format: row.format, hand: row.hand, power, ...sit, correct };
}

/** Hands that can go all-in at this threshold. */
export function shoveSet(values: Record<string, number>, threshold: number): string[] {
  return Object.keys(values).filter((h) => values[h] >= threshold);
}

/** Weakest shovable hands: those sharing the smallest power number that still reaches the threshold. */
export function weakestShoves(values: Record<string, number>, threshold: number): string[] {
  const set = shoveSet(values, threshold);
  if (!set.length) return [];
  const min = Math.min(...set.map((h) => values[h]));
  return set.filter((h) => values[h] === min);
}

export function explain(q: Question, values: Record<string, number>): string {
  const div = q.ante ? 2.5 : 1.5;
  const mCalc = `${q.stackBb}bb ÷ ${div} = ${+(q.stackBb / div).toFixed(2)} → M=${q.m}`;
  if (q.format === "lv1") return `${q.hand} のパワーナンバーは ${q.power}`;
  if (q.format === "lv2") return mCalc;
  const prod = `${q.m} × ${q.behind} = ${q.threshold}`;
  if (q.format === "lv3") {
    const verdict = q.correct === "allin" ? "オールイン" : "フォールド";
    const cmp = q.threshold < q.power ? "<" : q.threshold === q.power ? "＝" : ">";
    return `${mCalc}、後ろ${q.behind}人で ${prod}。${q.hand} のパワーナンバーは ${q.power}（${q.threshold} ${cmp} ${q.power}）なので${verdict}`;
  }
  const weakest = weakestShoves(values, q.threshold);
  const head = `${mCalc}、後ろ${q.behind}人で ${prod}。パワーナンバー ${q.threshold} 以上がオールイン。`;
  if (q.format === "lv4") {
    return `${head}最弱は ${weakest.join("・")}（${weakest.length ? values[weakest[0]] : "-"}）`;
  }
  return `${head}（${shoveSet(values, q.threshold).length}ハンド）`;
}

export function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
