"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  checkCredentials,
  createSessionToken,
  verifySessionToken,
} from "@/lib/auth";
import { getDb, type Stmt } from "@/lib/db";
import { ALL_HANDS, CATEGORIES } from "@/lib/hands";
import type { BandConfig, QuizSettings } from "@/lib/model";

async function requireAuth() {
  const jar = await cookies();
  if (!(await verifySessionToken(jar.get(SESSION_COOKIE)?.value))) {
    throw new Error("unauthorized");
  }
}

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  // slow down brute force attempts
  await new Promise((r) => setTimeout(r, 800));
  const ok = await checkCredentials(String(form.get("username") ?? ""), String(form.get("password") ?? ""));
  if (!ok) return "ユーザー名またはパスワードが違います";
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect("/");
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function saveTable(values: Record<string, number>, bandConfig: BandConfig) {
  await requireAuth();
  const valid = new Set(ALL_HANDS);
  const entries = Object.entries(values).filter(
    ([h, v]) => valid.has(h) && Number.isInteger(v) && v >= 0 && v <= 9999,
  );
  await getDb().transaction([
    ["delete from power_numbers"],
    ...(entries.length
      ? [
          [
            "insert into power_numbers (hand, value) select * from unnest($1::text[], $2::int[])",
            [entries.map((e) => e[0]), entries.map((e) => e[1])],
          ] as Stmt,
        ]
      : []),
    [
      `insert into settings (key, value) values ('bands', $1::jsonb)
       on conflict (key) do update set value = excluded.value`,
      [JSON.stringify(bandConfig)],
    ],
  ]);
  revalidatePath("/", "layout");
}

export async function saveNote(hand: string, body: string) {
  await requireAuth();
  if (!ALL_HANDS.includes(hand)) throw new Error("bad hand");
  const db = getDb();
  if (body.trim() === "") {
    await db.query("delete from hand_notes where hand = $1", [hand]);
  } else {
    await db.query(
      `insert into hand_notes (hand, body) values ($1, $2)
       on conflict (hand) do update set body = excluded.body`,
      [hand, body.slice(0, 2000)],
    );
  }
  revalidatePath("/", "layout");
}

export async function saveSettings(s: QuizSettings) {
  await requireAuth();
  const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n) || 0));
  const stackMin = clamp(s.stackMin, 1, 200);
  const clean: QuizSettings = {
    timeLimitEnabled: !!s.timeLimitEnabled,
    seconds: {
      lv1: clamp(s.seconds.lv1, 0, 120),
      lv2: clamp(s.seconds.lv2, 0, 120),
      lv3: clamp(s.seconds.lv3, 0, 120),
      lv4: clamp(s.seconds.lv4, 0, 600),
      lv5: clamp(s.seconds.lv5, 0, 600),
    },
    stackMin,
    stackMax: Math.max(stackMin, clamp(s.stackMax, 1, 200)),
    categories: s.categories.filter((c) => CATEGORIES.some((x) => x.id === c)),
    anteMode: ["both", "ante", "noante"].includes(s.anteMode) ? s.anteMode : "both",
  };
  await getDb().query(
    `insert into settings (key, value) values ('quiz', $1::jsonb)
     on conflict (key) do update set value = excluded.value`,
    [JSON.stringify(clean)],
  );
  revalidatePath("/", "layout");
}

export type AnswerRecord = {
  format: "lv1" | "lv2" | "lv3" | "lv4" | "lv5";
  hand: string;
  stackBb: number;
  ante: boolean;
  seated: number;
  position: string;
  behind: number;
  answer: string;
  correct: boolean;
  elapsedMs: number;
};

const INTERVAL_DAYS = [1, 3, 7, 14, 30];

/** Today in Japan time as YYYY-MM-DD. */
function todayJst(offsetDays = 0) {
  return new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 10);
}

export async function recordAnswer(a: AnswerRecord) {
  await requireAuth();
  const handFormat = a.format === "lv1" || a.format === "lv3";
  if (handFormat && !ALL_HANDS.includes(a.hand)) throw new Error("bad hand");
  if (!["lv1", "lv2", "lv3", "lv4", "lv5"].includes(a.format)) throw new Error("bad format");
  const db = getDb();
  await db.query(
    `insert into answers (format, hand, stack_bb, ante, seated, position, behind, answer, correct, elapsed_ms)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      a.format,
      String(a.hand).slice(0, 8),
      Math.round(a.stackBb),
      a.ante,
      Math.round(a.seated),
      String(a.position).slice(0, 16),
      Math.round(a.behind),
      String(a.answer).slice(0, 32),
      a.correct,
      Math.round(a.elapsedMs),
    ],
  );

  // spaced repetition is tracked per hand, only where the hand itself is being tested
  if (!handFormat) return;
  const prev = await db.query<{ streak: number }>("select streak from hand_stats where hand = $1", [a.hand]);
  const streak = a.correct ? (prev[0]?.streak ?? 0) + 1 : 0;
  const days = INTERVAL_DAYS[Math.min(streak, INTERVAL_DAYS.length - 1)];
  await db.query(
    `insert into hand_stats (hand, correct_count, wrong_count, streak, last_answered, next_due)
     values ($1, $2, $3, $4, $5::date, $6::date)
     on conflict (hand) do update set
       correct_count = hand_stats.correct_count + excluded.correct_count,
       wrong_count = hand_stats.wrong_count + excluded.wrong_count,
       streak = excluded.streak,
       last_answered = excluded.last_answered,
       next_due = excluded.next_due`,
    [a.hand, a.correct ? 1 : 0, a.correct ? 0 : 1, streak, todayJst(), todayJst(days)],
  );
}
