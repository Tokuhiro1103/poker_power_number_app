"use client";

import { useRef, useState, useTransition } from "react";
import { saveTable } from "../../actions";
import ColorSelect from "@/components/ColorSelect";
import HandCell, { HandGrid } from "@/components/HandCell";
import { Button, Card, inputCls } from "@/components/ui";
import { ALL_HANDS, GRID } from "@/lib/hands";
import { colorFor, type BandConfig } from "@/lib/model";

export default function Editor({
  initialValues,
  initialBands,
}: {
  initialValues: Record<string, number>;
  initialBands: BandConfig;
}) {
  const [values, setValues] = useState(initialValues);
  const [bands, setBands] = useState(initialBands);
  const [selected, setSelected] = useState<string>(ALL_HANDS[0]);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const select = (h: string) => {
    setSelected(h);
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  const setValue = (h: string, raw: string) => {
    setDirty(true);
    setValues((prev) => {
      const next = { ...prev };
      if (raw === "") delete next[h];
      else next[h] = Math.min(9999, Number(raw));
      return next;
    });
  };

  const moveNext = () => {
    const i = ALL_HANDS.indexOf(selected);
    select(ALL_HANDS[(i + 1) % ALL_HANDS.length]);
  };

  const updateBands = (patch: Partial<BandConfig>) => {
    setDirty(true);
    setBands((b) => ({ ...b, ...patch }));
  };
  const updateBand = (i: number, patch: Partial<BandConfig["bands"][number]>) =>
    updateBands({ bands: bands.bands.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  const save = () =>
    start(async () => {
      try {
        await saveTable(values, bands);
        setDirty(false);
        setMessage("保存しました");
      } catch {
        setMessage("保存に失敗しました");
      }
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_1fr]">
      <div>
        <HandGrid>
          {GRID.flat().map((h) => (
            <HandCell
              key={h}
              hand={h}
              value={values[h]}
              color={colorFor(values[h], bands)}
              sel={h === selected}
              onClick={() => select(h)}
            />
          ))}
        </HandGrid>
        <p className="mt-2 text-sm text-muted">
          入力済み {Object.keys(values).length} / {ALL_HANDS.length}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <Card title="選択中のハンド">
          <div className="flex items-center gap-3">
            <span className="w-14 text-lg font-bold">{selected}</span>
            <input
              ref={inputRef}
              type="number"
              inputMode="numeric"
              min={0}
              max={9999}
              className={`${inputCls} max-w-32`}
              value={values[selected] ?? ""}
              placeholder="未入力"
              onChange={(e) => setValue(selected, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  moveNext();
                }
              }}
            />
            <Button onClick={moveNext}>次へ</Button>
          </div>
        </Card>

        <Card title="数値帯と色">
          <div className="flex flex-col gap-3">
            {bands.bands.map((b, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  className={`${inputCls} w-24`}
                  value={b.min}
                  onChange={(e) => updateBand(i, { min: Number(e.target.value) })}
                />
                <span className="text-sm text-muted">以上</span>
                <ColorSelect value={b.color} onChange={(color) => updateBand(i, { color })} />
                <Button onClick={() => updateBands({ bands: bands.bands.filter((_, j) => j !== i) })}>削除</Button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-24 px-3 text-sm text-muted">
                {bands.bands.length ? `${Math.min(...bands.bands.map((b) => b.min))} 未満` : "すべて"}
              </span>
              <span className="w-10" />
              <ColorSelect value={bands.belowColor} onChange={(belowColor) => updateBands({ belowColor })} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-24 px-3 text-sm text-muted">未入力</span>
              <span className="w-10" />
              <ColorSelect value={bands.emptyColor} onChange={(emptyColor) => updateBands({ emptyColor })} />
            </div>
            <div>
              <Button onClick={() => updateBands({ bands: [...bands.bands, { min: 0, color: "#4caf50" }] })}>
                ＋ 帯を追加
              </Button>
            </div>
          </div>
        </Card>

        <div className="flex items-center gap-3">
          <Button variant="primary" onClick={save} disabled={pending || !dirty}>
            {pending ? "保存中…" : "保存"}
          </Button>
          <span className="text-sm text-muted">{dirty ? "未保存の変更があります" : message}</span>
        </div>
      </div>
    </div>
  );
}
