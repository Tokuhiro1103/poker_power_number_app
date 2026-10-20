import { getDb } from "./db";
import { DEFAULT_BANDS, DEFAULT_SETTINGS, type BandConfig, type QuizSettings, type TableState } from "./model";

type KV = { hand: string; value: number };
type Note = { hand: string; body: string };

export async function loadSetting<T extends object>(key: string, fallback: T): Promise<T> {
  const rows = await getDb().query<{ value: object }>("select value from settings where key = $1", [key]);
  return rows[0] ? { ...fallback, ...rows[0].value } : fallback;
}

export async function loadTableState(): Promise<TableState> {
  const db = getDb();
  const [nums, notes, bandConfig] = await Promise.all([
    db.query<KV>("select hand, value from power_numbers"),
    db.query<Note>("select hand, body from hand_notes"),
    loadSetting<BandConfig>("bands", DEFAULT_BANDS),
  ]);
  return {
    values: Object.fromEntries(nums.map((r) => [r.hand, r.value])),
    notes: Object.fromEntries(notes.map((r) => [r.hand, r.body])),
    bandConfig,
  };
}

export async function loadQuizSettings(): Promise<QuizSettings> {
  const stored = await loadSetting<Partial<QuizSettings>>("quiz", {});
  return { ...DEFAULT_SETTINGS, ...stored, seconds: { ...DEFAULT_SETTINGS.seconds, ...stored.seconds } };
}

/** Hands whose spaced-repetition date has come (JST). */
export async function loadDueHands(): Promise<string[]> {
  const rows = await getDb().query<{ hand: string }>(
    "select hand from hand_stats where next_due <= (now() at time zone 'Asia/Tokyo')::date",
  );
  return rows.map((r) => r.hand);
}

export type WrongRow = {
  format: "lv1" | "lv2" | "lv3";
  hand: string;
  stackBb: number;
  ante: boolean;
  seated: number;
  position: string;
};

/**
 * Situations answered wrong in the last 30 days and not answered correctly since
 * (newest wrong answer per situation).
 */
export async function loadWrongSituations(limit = 50): Promise<WrongRow[]> {
  const rows = await getDb().query<{
    format: WrongRow["format"];
    hand: string;
    stack_bb: number;
    ante: boolean;
    seated: number;
    position: string;
  }>(
    `select distinct on (format, hand, stack_bb, ante, seated, position)
            format, hand, stack_bb, ante, seated, position, answered_at
       from answers w
      where not correct
        and format in ('lv1','lv2','lv3')
        and answered_at > now() - interval '30 days'
        and not exists (
          select 1 from answers c
           where c.correct and c.answered_at > w.answered_at
             and c.format = w.format and c.hand = w.hand and c.stack_bb = w.stack_bb
             and c.ante = w.ante and c.seated = w.seated and c.position = w.position)
      order by format, hand, stack_bb, ante, seated, position, answered_at desc`,
  );
  return rows.slice(0, limit).map((r) => ({
    format: r.format,
    hand: r.hand,
    stackBb: r.stack_bb,
    ante: r.ante,
    seated: r.seated,
    position: r.position,
  }));
}

export type DayStat = { day: string; total: number; correct: number; avgMs: number };
export type HandAcc = { hand: string; total: number; correct: number };

export type Stats = {
  days: DayStat[];
  hands: HandAcc[];
  totalAnswered: number;
  correctStreak: number;
  studyDayStreak: number;
  dueCount: number;
};

const JST_DAY = "(answered_at at time zone 'Asia/Tokyo')::date";

export async function loadStats(): Promise<Stats> {
  const db = getDb();
  const [days, hands, recent, studyDays, due, total] = await Promise.all([
    db.query<{ day: string; total: string; correct: string; avg_ms: string }>(
      `select ${JST_DAY}::text as day, count(*) as total, count(*) filter (where correct) as correct,
              avg(elapsed_ms) as avg_ms
         from answers where answered_at > now() - interval '60 days'
        group by 1 order by 1`,
    ),
    db.query<{ hand: string; total: string; correct: string }>(
      `select hand, count(*) as total, count(*) filter (where correct) as correct
         from answers where format in ('lv1','lv3') group by hand`,
    ),
    db.query<{ correct: boolean }>("select correct from answers order by id desc limit 1000"),
    db.query<{ day: string }>(`select distinct ${JST_DAY}::text as day from answers order by 1 desc limit 400`),
    loadDueHands(),
    db.query<{ n: string }>("select count(*) as n from answers"),
  ]);

  let correctStreak = 0;
  for (const r of recent) {
    if (!r.correct) break;
    correctStreak++;
  }

  // consecutive study days, counting back from today (or yesterday if nothing yet today)
  const dayMs = 86400e3;
  const jstDay = (offset: number) => new Date(Date.now() + 9 * 3600e3 - offset * dayMs).toISOString().slice(0, 10);
  const set = new Set(studyDays.map((d) => d.day));
  let studyDayStreak = 0;
  let offset = set.has(jstDay(0)) ? 0 : 1;
  while (set.has(jstDay(offset))) {
    studyDayStreak++;
    offset++;
  }

  return {
    days: days.map((d) => ({ day: d.day, total: Number(d.total), correct: Number(d.correct), avgMs: Number(d.avg_ms) })),
    hands: hands.map((h) => ({ hand: h.hand, total: Number(h.total), correct: Number(h.correct) })),
    totalAnswered: Number(total[0]?.n ?? 0),
    correctStreak,
    studyDayStreak,
    dueCount: due.length,
  };
}
