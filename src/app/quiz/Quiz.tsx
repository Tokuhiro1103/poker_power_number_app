"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { recordAnswer } from "../actions";
import HandCell from "@/components/HandCell";
import TableDiagram from "@/components/TableDiagram";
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

const NEUTRAL = "#d1d5db";
const PICKED = "#93c5fd";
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

  const limitFor = (f: Format) => (settings.timeLimitEnabled && settings.seconds[f] > 0 ? settings.seconds[f] : null);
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
    [values, settings, due, review],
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
        <p className="muted">
          出題スタック {settings.stackMin}〜{settings.stackMax}bb /{" "}
          {settings.timeLimitEnabled ? "制限時間あり" : "制限時間なし"}（設定で変更できます）
          {due.length > 0 && ` / 復習期限のハンド ${due.length}個を優先して出題`}
        </p>
        <div className="menu">
          {FORMATS.map((f) => (
            <a
              key={f}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setMode(f);
                setStats({ done: 0, ok: 0, streak: 0 });
                next(f);
              }}
            >
              <strong>{FORMAT_INFO[f].label}</strong>
              <br />
              <span className="muted">{FORMAT_INFO[f].desc}</span>
            </a>
          ))}
        </div>
      </>
    );
  }

  if (finished) {
    return (
      <div className="panel">
        <div className="big">{review?.length ? "復習完了" : "復習する問題はありません"}</div>
        <p className="muted">
          {stats.done > 0 && `${stats.ok}/${stats.done} 正解`}
        </p>
      </div>
    );
  }

  if (!q) {
    return (
      <>
        <p className="error">条件に合う入力済みハンドがありません。表の編集か設定を見直してください。</p>
        <button className="btn ghost" onClick={() => setMode(null)}>戻る</button>
      </>
    );
  }

  const hero = q.seats[q.heroIndex];
  const gridFormat = q.format === "lv4" || q.format === "lv5";
  const truth = gridFormat && result ? new Set(q.format === "lv4" ? weakestShoves(values, q.threshold) : shoveSet(values, q.threshold)) : null;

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
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        {review ? <span /> : <button className="btn ghost" onClick={() => setMode(null)}>やめる</button>}
        <span className="muted">
          {FORMAT_INFO[q.format].label} · {stats.ok}/{stats.done} 正解 · 連続 {stats.streak}
        </span>
      </div>

      {limit !== null && (
        <div className="timer">
          <div style={{ width: `${Math.max(0, ((left ?? 0) / limit) * 100)}%` }} />
        </div>
      )}

      <div className="panel">
        {q.format === "lv1" && (
          <div className="big">
            {q.hand} <span className="muted">のパワーナンバーは？</span>
          </div>
        )}
        {q.format === "lv2" && (
          <div className="big">
            {q.stackBb}bb · {q.ante ? "アンティあり" : "アンティなし"} <span className="muted">のMは？</span>
          </div>
        )}
        {q.format !== "lv1" && q.format !== "lv2" && (
          <>
            {q.format === "lv3" && <div className="big">{q.hand}</div>}
            {q.format === "lv4" && <div className="big">オールインできる最弱のハンドは？</div>}
            {q.format === "lv5" && <div className="big">オールインできるハンドを全部選ぶ</div>}
            <div>
              {q.stackBb}bb · {q.ante ? "アンティあり" : "アンティなし"} · {q.seated}人着席 · 自分は
              <strong> {hero.name}</strong>（前は全員フォールド）
            </div>
            <TableDiagram seats={q.seats} heroIndex={q.heroIndex} />
            <div className="muted">黄: 自分 / 青: 後ろ / 灰: フォールド済み</div>
          </>
        )}
      </div>

      {gridFormat && (
        <>
          <div className="grid">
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
                  className={`${filled ? "" : "dim"} ${picked.has(h) && !result ? "sel" : ""}`}
                  onClick={() => togglePick(h)}
                />
              );
            })}
          </div>
          {!result && (
            <p>
              <button className="btn" disabled={picked.size === 0} onClick={() => answer("grid")}>
                回答（{picked.size}個選択）
              </button>
            </p>
          )}
        </>
      )}

      {!result && (q.format === "lv1" || q.format === "lv2") && (
        <form
          className="row"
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
            style={{ width: 140 }}
            autoFocus
          />
          <button className="btn" disabled={input === ""}>回答</button>
        </form>
      )}

      {!result && q.format === "lv3" && (
        <div className="row">
          <button className="btn big-btn" onClick={() => answer("allin")}>オールイン</button>
          <button className="btn ghost big-btn" onClick={() => answer("fold")}>フォールド</button>
        </div>
      )}

      {result && (
        <div className="panel">
          <div className={result.ok ? "ok big" : "error big"}>
            {result.ok ? "正解" : result.timeout ? "時間切れ" : "不正解"}
          </div>
          {!result.ok && !result.timeout && !gridFormat && (
            <div>
              あなたの回答: {q.format === "lv3" ? (result.given === "allin" ? "オールイン" : "フォールド") : result.given}
            </div>
          )}
          {gridFormat && (
            <div className="muted">緑: 正解のハンド / 赤: 選んだが誤り</div>
          )}
          <p>{explain(q, values)}</p>
          <button className="btn" onClick={() => next(mode)}>次の問題（Enter）</button>
        </div>
      )}
    </>
  );
}
