"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { recordAnswer } from "@/app/actions";
import HandCell, { HandGrid } from "@/components/HandCell";
import TableDiagram from "@/components/TableDiagram";
import { Button, Card, Segmented, inputCls } from "@/components/ui";
import { GRID } from "@/lib/hands";
import type { QuizSettings } from "@/lib/model";
import {
  FORMATS,
  FORMAT_INFO,
  explain,
  makeQuestion,
  shoveSet,
  weakestShoves,
  type Format,
  type Question,
} from "@/lib/quiz";

type Result = { given: string; ok: boolean; timeout: boolean; picked: string[] };
type Mode = Format | "review";

const NEUTRAL = "#3a4556";
const PICKED = "#5eead4";
const GOOD = "#4caf50";
const BAD = "#e5484d";

export default function Quiz({
  values,
  settings,
  due,
  review,
}: {
  values: Record<string, number>;
  settings: QuizSettings;
  due: string[];
  /** when set, ask exactly these questions (review mode) */
  review?: Question[];
}) {
  const [mode, setMode] = useState<Mode | null>(review ? "review" : null);
  /** per-session switch; starts from the saved setting */
  const [timed, setTimed] = useState(settings.timeLimitEnabled);
  const [q, setQ] = useState<Question | null>(null);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [input, setInput] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [left, setLeft] = useState<number | null>(null);
  const [stats, setStats] = useState({ done: 0, ok: 0, streak: 0 });
  const startedAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const reviewIndex = useRef(0);
  /** hands missed this session: ask again a few questions later */
  const retry = useRef<{ hand: string; at: number }[]>([]);
  const doneCount = useRef(0);

  const limitFor = (f: Format) => (timed && settings.seconds[f] > 0 ? settings.seconds[f] : null);
  const limit = q ? limitFor(q.format) : null;

  const next = useCallback(
    (m: Mode) => {
      let nq: Question | null;
      if (m === "review") {
        nq = review?.[reviewIndex.current++] ?? null;
        if (!nq) {
          setFinished(true);
          setQ(null);
          return;
        }
      } else {
        const idx = retry.current.findIndex((r) => r.at <= doneCount.current);
        const forceHand = idx >= 0 && (m === "lv1" || m === "lv3") ? retry.current[idx].hand : undefined;
        if (idx >= 0 && forceHand) retry.current.splice(idx, 1);
        nq = makeQuestion(m, values, settings, { due, forceHand });
      }
      setQ(nq);
      setResult(null);
      setInput("");
      setPicked(new Set());
      setLeft(nq ? limitFor(nq.format) : null);
      startedAt.current = performance.now();
      setTimeout(() => inputRef.current?.focus(), 0);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values, settings, due, review, timed],
  );

  const judge = (given: string, chosen: string[]): boolean => {
    if (!q) return false;
    if (q.format === "lv4") {
      const h = chosen[0];
      return !!h && weakestShoves(values, q.threshold).includes(h);
    }
    if (q.format === "lv5") {
      const truth = shoveSet(values, q.threshold);
      return truth.length === chosen.length && truth.every((h) => chosen.includes(h));
    }
    return given === q.correct;
  };

  const answer = useCallback(
    (given: string, timeout = false) => {
      if (!q || result) return;
      const elapsedMs = performance.now() - startedAt.current;
      const chosen = [...picked];
      const ok = !timeout && judge(given, chosen);
      setResult({ given, ok, timeout, picked: chosen });
      doneCount.current += 1;
      if (!ok && (q.format === "lv1" || q.format === "lv3")) {
        retry.current.push({ hand: q.hand, at: doneCount.current + 3 });
      }
      setStats((s) => ({ done: s.done + 1, ok: s.ok + (ok ? 1 : 0), streak: ok ? s.streak + 1 : 0 }));
      const recorded =
        q.format === "lv4" ? (chosen[0] ?? "-") : q.format === "lv5" ? `${chosen.length}hands` : given;
      recordAnswer({
        format: q.format,
        hand: q.format === "lv4" || q.format === "lv5" ? "-" : q.hand,
        stackBb: q.stackBb,
        ante: q.ante,
        seated: q.seated,
        position: q.seats[q.heroIndex].name,
        behind: q.behind,
        answer: timeout ? "timeout" : recorded,
        correct: ok,
        elapsedMs,
      }).catch(() => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q, result, picked, values],
  );

  // countdown
  useEffect(() => {
    if (!q || result || limit === null) return;
    const id = setInterval(() => {
      const remain = limit - (performance.now() - startedAt.current) / 1000;
      if (remain <= 0) {
        setLeft(0);
        answer("", true);
      } else {
        setLeft(remain);
      }
    }, 100);
    return () => clearInterval(id);
  }, [q, result, limit, answer]);

  // Enter advances after feedback
  useEffect(() => {
    if (!result || !mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") next(mode);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, mode, next]);

  // review mode starts immediately
  useEffect(() => {
    if (review) next("review");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mode) {
    return (
      <>
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <TimerToggle timed={timed} onChange={setTimed} />
          <p className="text-sm text-muted">
            出題スタック {settings.stackMin}〜{settings.stackMax}bb（秒数などは設定で変更できます）
            {due.length > 0 && ` / 復習期限のハンド ${due.length}個を優先して出題`}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setMode(f);
                setStats({ done: 0, ok: 0, streak: 0 });
                next(f);
              }}
              className="rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-accent/60"
            >
              <div className="font-semibold">{FORMAT_INFO[f].label}</div>
              <div className="mt-1 text-sm text-muted">{FORMAT_INFO[f].desc}</div>
            </button>
          ))}
        </div>
      </>
    );
  }

  if (finished) {
    return (
      <Card className="max-w-md">
        <div className="text-xl font-bold">{review?.length ? "復習完了" : "復習する問題はありません"}</div>
        {stats.done > 0 && (
          <p className="mt-1 text-sm text-muted">
            {stats.ok}/{stats.done} 正解
          </p>
        )}
      </Card>
    );
  }

  if (!q) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-danger">条件に合う入力済みハンドがありません。表の編集か設定を見直してください。</p>
        <Button onClick={() => setMode(null)}>戻る</Button>
      </div>
    );
  }

  const hero = q.seats[q.heroIndex];
  const gridFormat = q.format === "lv4" || q.format === "lv5";
  const truth =
    gridFormat && result
      ? new Set(q.format === "lv4" ? weakestShoves(values, q.threshold) : shoveSet(values, q.threshold))
      : null;

  const togglePick = (h: string) => {
    if (result || values[h] === undefined) return;
    setPicked((s) => {
      if (q.format === "lv4") return new Set([h]);
      const n = new Set(s);
      if (n.has(h)) n.delete(h);
      else n.add(h);
      return n;
    });
  };

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3 text-sm text-muted">
        {review ? <TimerToggle timed={timed} onChange={setTimed} /> : <Button onClick={() => setMode(null)}>やめる</Button>}
        <span>
          {FORMAT_INFO[q.format].label} · {stats.ok}/{stats.done} 正解 · 連続 {stats.streak}
        </span>
      </div>

      {limit !== null && (
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full bg-accent transition-[width] duration-100 ease-linear"
            style={{ width: `${Math.max(0, ((left ?? 0) / limit) * 100)}%` }}
          />
        </div>
      )}

      <Card>
        {q.format === "lv1" && (
          <div className="text-3xl font-bold">
            {q.hand} <span className="text-base font-normal text-muted">のパワーナンバーは？</span>
          </div>
        )}
        {q.format === "lv2" && (
          <div className="text-3xl font-bold">
            {q.stackBb}bb · {q.ante ? "アンティあり" : "アンティなし"}{" "}
            <span className="text-base font-normal text-muted">のMは？</span>
          </div>
        )}
        {q.format !== "lv1" && q.format !== "lv2" && (
          <div className="flex flex-col gap-3">
            {q.format === "lv3" && <div className="text-3xl font-bold">{q.hand}</div>}
            {q.format === "lv4" && <div className="text-xl font-bold">オールインできる最弱のハンドは？</div>}
            {q.format === "lv5" && <div className="text-xl font-bold">オールインできるハンドを全部選ぶ</div>}
            <div className="text-sm">
              {q.stackBb}bb · {q.ante ? "アンティあり" : "アンティなし"} · {q.seated}人着席 · 自分は
              <strong className="text-accent"> {hero.name}</strong>（前は全員フォールド）
            </div>
            <TableDiagram seats={q.seats} heroIndex={q.heroIndex} />
            <div className="text-xs text-muted">ミント: 自分 / 水色: 後ろ / 灰: フォールド済み</div>
          </div>
        )}
      </Card>

      {gridFormat && (
        <>
          <HandGrid>
            {GRID.flat().map((h) => {
              const filled = values[h] !== undefined;
              let color = NEUTRAL;
              if (picked.has(h)) color = PICKED;
              if (truth) {
                if (truth.has(h)) color = GOOD;
                else if (picked.has(h)) color = BAD;
              }
              return (
                <HandCell
                  key={h}
                  hand={h}
                  value={result ? values[h] : undefined}
                  color={color}
                  dim={!filled}
                  sel={picked.has(h) && !result}
                  onClick={() => togglePick(h)}
                />
              );
            })}
          </HandGrid>
          {!result && (
            <div>
              <Button variant="primary" disabled={picked.size === 0} onClick={() => answer("grid")}>
                回答（{picked.size}個選択）
              </Button>
            </div>
          )}
        </>
      )}

      {!result && (q.format === "lv1" || q.format === "lv2") && (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (input !== "") answer(String(Number(input)));
          }}
        >
          <input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            min={0}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className={`${inputCls} max-w-40 text-lg`}
            autoFocus
          />
          <Button type="submit" variant="primary" disabled={input === ""}>
            回答
          </Button>
        </form>
      )}

      {!result && q.format === "lv3" && (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="primary" size="lg" onClick={() => answer("allin")}>
            オールイン
          </Button>
          <Button size="lg" onClick={() => answer("fold")}>
            フォールド
          </Button>
        </div>
      )}

      {result && (
        <Card className={result.ok ? "border-ok/50" : "border-danger/50"}>
          <div className={`text-2xl font-bold ${result.ok ? "text-ok" : "text-danger"}`}>
            {result.ok ? "正解" : result.timeout ? "時間切れ" : "不正解"}
          </div>
          {!result.ok && !result.timeout && !gridFormat && (
            <div className="mt-1 text-sm text-muted">
              あなたの回答: {q.format === "lv3" ? (result.given === "allin" ? "オールイン" : "フォールド") : result.given}
            </div>
          )}
          {gridFormat && <div className="mt-1 text-xs text-muted">緑: 正解のハンド / 赤: 選んだが誤り</div>}
          <p className="my-3 text-sm leading-relaxed">{explain(q, values)}</p>
          <Button variant="primary" onClick={() => next(mode)}>
            次の問題（Enter）
          </Button>
        </Card>
      )}
    </div>
  );
}

function TimerToggle({ timed, onChange }: { timed: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      制限時間
      <Segmented
        value={timed ? "on" : "off"}
        onChange={(v) => onChange(v === "on")}
        options={[
          { id: "on", label: "あり" },
          { id: "off", label: "なし" },
        ]}
      />
    </div>
  );
}
