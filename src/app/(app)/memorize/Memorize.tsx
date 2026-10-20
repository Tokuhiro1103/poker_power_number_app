"use client";

import { useState, useTransition } from "react";
import { saveNote } from "../../actions";
import HandCell, { HandGrid } from "@/components/HandCell";
import { Button, Card, Chip, Segmented, inputCls } from "@/components/ui";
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
    <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_1fr]">
      <div>
        <HandGrid>
          {GRID.flat().map((h) => {
            const v = values[h];
            const out = threshold !== null && (v === undefined || v < threshold);
            return (
              <HandCell
                key={h}
                hand={h}
                value={v}
                color={colorFor(v, bands)}
                dim={!test(h) || out}
                lit={threshold !== null && v !== undefined && v >= threshold}
                hideValue={mode === "card" && !flipped.has(h)}
                sel={focus === h}
                onClick={() => onCell(h)}
              />
            );
          })}
        </HandGrid>
      </div>

      <div className="flex flex-col gap-4">
        <Card title="表示">
          <div className="flex flex-col gap-3">
            <Segmented
              value={mode}
              onChange={(m) => {
                setMode(m);
                setFlipped(new Set());
              }}
              options={[
                { id: "view", label: "表示" },
                { id: "card", label: "暗記カード" },
              ]}
            />
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <Chip key={c.id} on={category === c.id} onClick={() => setCategory(c.id)}>
                  {c.label}
                </Chip>
              ))}
            </div>
          </div>
        </Card>

        <Card title="しきい値スライダー">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={maxValue}
              value={threshold ?? 0}
              className="flex-1"
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
            <strong className="w-14 text-right tabular-nums">{threshold === null ? "—" : `≥ ${threshold}`}</strong>
            <Button onClick={() => setThreshold(null)}>解除</Button>
          </div>
          <p className="mt-2 text-xs text-muted">
            M × 後ろの人数の値に合わせると、オールインできるハンドが光ります。
          </p>
        </Card>

        {focus && (
          <Card
            title={
              <span>
                <span className="text-base font-bold text-fg">{focus}</span>
                <span className="ml-2">パワーナンバー {values[focus] ?? "未入力"}</span>
              </span>
            }
          >
            <textarea
              rows={3}
              className={`${inputCls} w-full`}
              value={draft}
              placeholder="覚え方メモ"
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="mt-3">
              <Button variant="primary" onClick={saveMemo} disabled={pending || draft === (notes[focus] ?? "")}>
                {pending ? "保存中…" : "メモを保存"}
              </Button>
            </div>
          </Card>
        )}

        <Card title="後ろの人数 早見表（数字＝SB・BBを含む後ろの人数）">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-xs">
              <tbody>
                {Array.from({ length: MAX_SEATS - 1 }, (_, i) => MAX_SEATS - i).map((n) => (
                  <tr key={n}>
                    <th className="whitespace-nowrap py-1 pr-2 text-left font-normal text-muted">{n}人</th>
                    {seatsFor(n).map((s) => (
                      <td key={s.name} className="border border-line px-1.5 py-1">
                        <div className="text-muted">{s.name === "BTN/SB" ? "BTN" : s.name}</div>
                        <div className="font-bold text-fg">{s.behind}</div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
