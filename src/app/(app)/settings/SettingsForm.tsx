"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/app/actions";
import { Button, Card, Chip, inputCls } from "@/components/ui";
import { CATEGORIES } from "@/lib/hands";
import type { QuizSettings } from "@/lib/model";

const FORMAT_LABELS = { lv1: "Lv1 数値当て", lv2: "Lv2 M値", lv3: "Lv3 本番形式", lv4: "逆引き", lv5: "グリッド塗り" } as const;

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
    <div className="flex max-w-2xl flex-col gap-4">
      <Card title="制限時間">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={s.timeLimitEnabled}
            onChange={(e) => setS({ ...s, timeLimitEnabled: e.target.checked })}
          />
          制限時間を使う
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(Object.keys(FORMAT_LABELS) as (keyof typeof FORMAT_LABELS)[]).map((k) => (
            <label key={k} className="flex items-center justify-between gap-3 text-sm text-muted">
              {FORMAT_LABELS[k]}
              <span className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  className={`${inputCls} w-20`}
                  value={s.seconds[k]}
                  disabled={!s.timeLimitEnabled}
                  onChange={(e) => setS({ ...s, seconds: { ...s.seconds, [k]: num(e.target.value) } })}
                />
                秒
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">0秒は制限なし。逆引き・グリッド塗りは制限なしがおすすめです。</p>
      </Card>

      <Card title="スタック範囲（bb）">
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            className={`${inputCls} w-24`}
            value={s.stackMin}
            onChange={(e) => setS({ ...s, stackMin: num(e.target.value) })}
          />
          <span className="text-muted">〜</span>
          <input
            type="number"
            min={1}
            className={`${inputCls} w-24`}
            value={s.stackMax}
            onChange={(e) => setS({ ...s, stackMax: num(e.target.value) })}
          />
        </div>
      </Card>

      <Card title="出題範囲">
        <p className="mb-3 text-xs text-muted">
          選んだ系統のいずれかに当てはまるハンドだけ出題します。何も選ばなければすべて。
        </p>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
            <Chip key={c.id} on={s.categories.includes(c.id)} onClick={() => toggleCat(c.id)}>
              {c.label}
            </Chip>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(
            [
              ["both", "アンティ両方"],
              ["ante", "アンティありのみ"],
              ["noante", "アンティなしのみ"],
            ] as const
          ).map(([id, label]) => (
            <Chip key={id} on={s.anteMode === id} onClick={() => setS({ ...s, anteMode: id })}>
              {label}
            </Chip>
          ))}
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button variant="primary" onClick={save} disabled={pending}>
          {pending ? "保存中…" : "保存"}
        </Button>
        {message && <span className="text-sm text-muted">{message}</span>}
      </div>
    </div>
  );
}
