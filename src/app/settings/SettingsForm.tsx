"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "../actions";
import { CATEGORIES } from "@/lib/hands";
import type { QuizSettings } from "@/lib/model";

export default function SettingsForm({ initial }: { initial: QuizSettings }) {
  const [s, setS] = useState(initial);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  const num = (v: string) => (v === "" ? 0 : Number(v));
  const toggleCat = (id: string) =>
    setS((x) => ({
      ...x,
      categories: x.categories.includes(id) ? x.categories.filter((c) => c !== id) : [...x.categories, id],
    }));

  const save = () =>
    start(async () => {
      try {
        await saveSettings(s);
        setMessage("保存しました");
      } catch {
        setMessage("保存に失敗しました");
      }
    });

  return (
    <>
      <h2>制限時間</h2>
      <label className="row">
        <input
          type="checkbox"
          checked={s.timeLimitEnabled}
          onChange={(e) => setS({ ...s, timeLimitEnabled: e.target.checked })}
        />
        制限時間を使う
      </label>
      <div className="row" style={{ marginTop: 8 }}>
        {(["lv1", "lv2", "lv3", "lv4", "lv5"] as const).map((k) => (
          <label key={k} className="row">
            {{ lv1: "Lv1", lv2: "Lv2", lv3: "Lv3", lv4: "逆引き", lv5: "グリッド塗り" }[k]}
            <input
              type="number"
              min={0}
              style={{ width: 80 }}
              value={s.seconds[k]}
              disabled={!s.timeLimitEnabled}
              onChange={(e) => setS({ ...s, seconds: { ...s.seconds, [k]: num(e.target.value) } })}
            />
            秒
          </label>
        ))}
      </div>
      <p className="muted">0秒は制限なし。逆引き・グリッド塗りは制限なしがおすすめです。</p>

      <h2>スタック範囲（bb）</h2>
      <div className="row">
        <input
          type="number"
          min={1}
          style={{ width: 90 }}
          value={s.stackMin}
          onChange={(e) => setS({ ...s, stackMin: num(e.target.value) })}
        />
        〜
        <input
          type="number"
          min={1}
          style={{ width: 90 }}
          value={s.stackMax}
          onChange={(e) => setS({ ...s, stackMax: num(e.target.value) })}
        />
      </div>

      <h2>出題範囲</h2>
      <p className="muted">選んだ系統のいずれかに当てはまるハンドだけ出題します。何も選ばなければすべて。</p>
      <div className="chips">
        {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
          <button
            key={c.id}
            className={`chip ${s.categories.includes(c.id) ? "on" : ""}`}
            onClick={() => toggleCat(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="chips">
        {(
          [
            ["both", "アンティ両方"],
            ["ante", "アンティありのみ"],
            ["noante", "アンティなしのみ"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} className={`chip ${s.anteMode === id ? "on" : ""}`} onClick={() => setS({ ...s, anteMode: id })}>
            {label}
          </button>
        ))}
      </div>

      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" onClick={save} disabled={pending}>
          {pending ? "保存中…" : "保存"}
        </button>
        {message && <span className="muted">{message}</span>}
      </div>
    </>
  );
}
