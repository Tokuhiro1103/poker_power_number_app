"use client";

import { useRef, useState, useTransition } from "react";
import { saveTable } from "../actions";
import HandCell from "@/components/HandCell";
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

  const updateBand = (i: number, patch: Partial<BandConfig["bands"][number]>) => {
    setDirty(true);
    setBands((b) => ({ ...b, bands: b.bands.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  };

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
    <>
      <p className="muted">入力済み: {Object.keys(values).length} / {ALL_HANDS.length}</p>
      <div className="grid">
        {GRID.flat().map((h) => (
          <HandCell
            key={h}
            hand={h}
            value={values[h]}
            color={colorFor(values[h], bands)}
            className={h === selected ? "sel" : ""}
            onClick={() => select(h)}
          />
        ))}
      </div>

      <div className="panel row">
        <strong style={{ minWidth: 48 }}>{selected}</strong>
        <input
          ref={inputRef}
          type="number"
          inputMode="numeric"
          min={0}
          max={9999}
          style={{ width: 120 }}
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
        <button className="btn ghost" onClick={moveNext}>次へ</button>
        <span className="muted">Enterで次のマスへ</span>
      </div>

      <h2>数値帯と色</h2>
      {bands.bands.map((b, i) => (
        <div className="bandrow" key={i}>
          <input type="number" value={b.min} onChange={(e) => updateBand(i, { min: Number(e.target.value) })} />
          <span>以上</span>
          <input type="color" value={b.color} onChange={(e) => updateBand(i, { color: e.target.value })} />
          <button
            className="btn ghost"
            onClick={() => {
              setDirty(true);
              setBands((x) => ({ ...x, bands: x.bands.filter((_, j) => j !== i) }));
            }}
          >
            削除
          </button>
        </div>
      ))}
      <div className="bandrow">
        <span>それ未満</span>
        <input
          type="color"
          value={bands.belowColor}
          onChange={(e) => {
            setDirty(true);
            setBands({ ...bands, belowColor: e.target.value });
          }}
        />
        <span>未入力</span>
        <input
          type="color"
          value={bands.emptyColor}
          onChange={(e) => {
            setDirty(true);
            setBands({ ...bands, emptyColor: e.target.value });
          }}
        />
      </div>
      <button
        className="btn ghost"
        onClick={() => {
          setDirty(true);
          setBands((x) => ({ ...x, bands: [...x.bands, { min: 0, color: "#4caf50" }] }));
        }}
      >
        帯を追加
      </button>

      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" onClick={save} disabled={pending || !dirty}>
          {pending ? "保存中…" : "保存"}
        </button>
        {dirty && <span className="muted">未保存の変更があります</span>}
        {!dirty && message && <span className="muted">{message}</span>}
      </div>
    </>
  );
}
