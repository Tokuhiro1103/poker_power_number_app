"use client";

import { useState, useTransition } from "react";
import { saveNote } from "../actions";
import HandCell from "@/components/HandCell";
import { CATEGORIES, GRID } from "@/lib/hands";
import { colorFor, type BandConfig } from "@/lib/model";
import { MAX_SEATS, seatsFor } from "@/lib/table";

type Mode = "view" | "card";

export default function Memorize({
  values,
  notes: initialNotes,
  bands,
}: {
  values: Record<string, number>;
  notes: Record<string, string>;
  bands: BandConfig;
}) {
  const [mode, setMode] = useState<Mode>("view");
  const [category, setCategory] = useState("all");
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [threshold, setThreshold] = useState<number | null>(null);
  const [notes, setNotes] = useState(initialNotes);
  const [focus, setFocus] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();

  const test = CATEGORIES.find((c) => c.id === category)!.test;
  const maxValue = Math.max(30, ...Object.values(values));

  const onCell = (h: string) => {
    if (mode === "card" && values[h] !== undefined) {
      setFlipped((s) => {
        const n = new Set(s);
        if (n.has(h)) n.delete(h);
        else n.add(h);
        return n;
      });
    }
    setFocus(h);
    setDraft(notes[h] ?? "");
  };

  const saveMemo = () =>
    start(async () => {
      if (!focus) return;
      await saveNote(focus, draft);
      setNotes((n) => {
        const next = { ...n };
        if (draft.trim() === "") delete next[focus];
        else next[focus] = draft;
        return next;
      });
    });

  return (
    <>
      <div className="chips">
        <button className={`chip ${mode === "view" ? "on" : ""}`} onClick={() => setMode("view")}>表示</button>
        <button
          className={`chip ${mode === "card" ? "on" : ""}`}
          onClick={() => {
            setMode("card");
            setFlipped(new Set());
          }}
        >
          暗記カード
        </button>
      </div>
      <div className="chips">
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${category === c.id ? "on" : ""}`} onClick={() => setCategory(c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid">
        {GRID.flat().map((h) => {
          const v = values[h];
          const classes = [
            !test(h) ? "dim" : "",
            mode === "card" && !flipped.has(h) ? "hidden" : "",
            threshold !== null && v !== undefined && v >= threshold ? "lit" : "",
            threshold !== null && (v === undefined || v < threshold) ? "dim" : "",
            focus === h ? "sel" : "",
          ];
          return (
            <HandCell
              key={h}
              hand={h}
              value={v}
              color={colorFor(v, bands)}
              className={classes.filter(Boolean).join(" ")}
              onClick={() => onCell(h)}
            />
          );
        })}
      </div>

      <h2>しきい値スライダー</h2>
      <div className="row">
        <input
          type="range"
          min={0}
          max={maxValue}
          value={threshold ?? 0}
          style={{ flex: 1 }}
          onChange={(e) => setThreshold(Number(e.target.value))}
        />
        <strong style={{ minWidth: 56 }}>{threshold === null ? "—" : `≥ ${threshold}`}</strong>
        <button className="btn ghost" onClick={() => setThreshold(null)}>解除</button>
      </div>
      <p className="muted">M × 後ろの人数 の値に合わせると、オールインできるハンドが光ります。</p>

      {focus && (
        <div className="panel">
          <div className="row">
            <strong>{focus}</strong>
            <span className="muted">パワーナンバー: {values[focus] ?? "未入力"}</span>
          </div>
          <textarea rows={3} value={draft} placeholder="覚え方メモ" onChange={(e) => setDraft(e.target.value)} />
          <p>
            <button className="btn" onClick={saveMemo} disabled={pending || draft === (notes[focus] ?? "")}>
              {pending ? "保存中…" : "メモを保存"}
            </button>
          </p>
        </div>
      )}

      <h2>後ろの人数 早見表</h2>
      <table className="seats">
        <thead>
          <tr>
            <th>着席</th>
            <th colSpan={MAX_SEATS}>UTG側 → BB（数字＝後ろの人数）</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: MAX_SEATS - 1 }, (_, i) => MAX_SEATS - i).map((n) => (
            <tr key={n}>
              <td>{n}人</td>
              {seatsFor(n).map((s) => (
                <td key={s.name}>
                  {s.name}
                  <br />
                  <strong>{s.behind}</strong>
                </td>
              ))}
              {Array.from({ length: MAX_SEATS - n }, (_, k) => (
                <td key={`e${k}`} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
